import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Debt Management Service
// ═══════════════════════════════════════════════════════════

/**
 * getDebtOverview — Summary cards (total, overdue, upcoming)
 */
export async function getDebtOverview() {
  const { data: orders, error } = await supabase
    .from('orders')
    .select('id, total_amount, paid_amount, debt_amount, payment_status, status, due_date, created_at, customer_id, customers(id, full_name, phone)')
    .neq('status', 'Đã huỷ')
    .neq('payment_status', 'Đã thanh toán')
    .gt('debt_amount', 0);

  if (error) return { success: false, message: error.message };

  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 86400000);
  let totalDebt = 0, overdueDebt = 0, upcomingDebt = 0;
  let overdueCustomers = new Set(), upcomingCustomers = new Set(), totalCustomers = new Set();

  for (const o of (orders || [])) {
    const debt = o.debt_amount || (o.total_amount - o.paid_amount);
    totalDebt += debt;
    totalCustomers.add(o.customer_id);

    if (o.due_date) {
      const due = new Date(o.due_date);
      if (due < now) {
        overdueDebt += debt;
        overdueCustomers.add(o.customer_id);
      } else if (due <= in7Days) {
        upcomingDebt += debt;
        upcomingCustomers.add(o.customer_id);
      }
    }
  }

  return {
    success: true,
    data: {
      totalDebt,
      totalCustomerCount: totalCustomers.size,
      overdueDebt,
      overdueCustomerCount: overdueCustomers.size,
      upcomingDebt,
      upcomingCustomerCount: upcomingCustomers.size,
    },
  };
}


/**
 * getDebtList — All orders with outstanding debt
 */
export async function getDebtList(filters = {}) {
  const { search, status: filterStatus } = filters;

  let query = supabase
    .from('orders')
    .select(`
      id, code, total_amount, paid_amount, debt_amount,
      payment_status, status, due_date, created_at, sales_channel,
      customers!left(id, full_name, phone, rank)
    `)
    .neq('status', 'Đã huỷ')
    .neq('payment_status', 'Đã thanh toán')
    .gt('debt_amount', 0)
    .order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) return { success: false, message: error.message };

  const now = new Date();
  let result = (data || []).map(o => {
    const debt = o.debt_amount || (o.total_amount - o.paid_amount);
    const dueDate = o.due_date ? new Date(o.due_date) : null;
    let debtStatus = 'unpaid';
    let daysInfo = '';
    if (o.paid_amount > 0 && debt > 0) debtStatus = 'partial';
    if (dueDate) {
      const diffMs = dueDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / 86400000);
      if (diffDays < 0) { debtStatus = 'overdue'; daysInfo = `Quá ${Math.abs(diffDays)} ngày`; }
      else if (diffDays <= 7) { debtStatus = 'upcoming'; daysInfo = `Còn ${diffDays} ngày`; }
      else { daysInfo = `Còn ${diffDays} ngày`; }
    }
    return { ...o, debtAmount: debt, debtStatus, daysInfo };
  });

  // Filter by search
  if (search) {
    const q = search.toLowerCase();
    result = result.filter(r =>
      r.customers?.full_name?.toLowerCase().includes(q) ||
      r.customers?.phone?.includes(q) ||
      r.code?.toLowerCase().includes(q)
    );
  }

  // Filter by status
  if (filterStatus && filterStatus !== 'all') {
    result = result.filter(r => r.debtStatus === filterStatus);
  }

  return { success: true, data: result };
}


/**
 * recordDebtPayment — Wrapper around recordAdditionalPayment
 * Returns updated order + remaining
 */
export async function recordDebtPayment(orderId, amount, method = 'Tiền mặt', note = null) {
  if (!amount || amount <= 0) return { success: false, message: 'Số tiền phải > 0' };

  // Get current order
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, total_amount, paid_amount')
    .eq('id', orderId)
    .single();

  if (fetchErr || !order) return { success: false, message: 'Không tìm thấy đơn hàng' };

  const remaining = order.total_amount - order.paid_amount;
  if (amount > remaining) return { success: false, message: `Số tiền vượt quá nợ còn lại (${remaining})` };

  const newPaid = order.paid_amount + amount;
  const newPaymentStatus = newPaid >= order.total_amount ? 'Đã thanh toán' : 'Thanh toán một phần';
  const newDebt = order.total_amount - newPaid;

  const { error: updateErr } = await supabase
    .from('orders')
    .update({
      paid_amount: newPaid,
      payment_status: newPaymentStatus,
      debt_amount: newDebt,
    })
    .eq('id', orderId);

  if (updateErr) return { success: false, message: updateErr.message };

  // Log payment
  await supabase.from('payment_logs').insert({
    order_id: orderId,
    amount,
    payment_method: method,
    note: note || 'Thu công nợ',
  });

  return { success: true, data: { remaining: newDebt, newPaymentStatus } };
}
