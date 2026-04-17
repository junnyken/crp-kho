import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Order Service (Complete CRUD + Payments)
// ═══════════════════════════════════════════════════════════

/**
 * createOrder — Tạo đơn hàng mới
 *
 * @param {Object} payload
 * @param {string|null} payload.customer_id
 * @param {string}      payload.created_by
 * @param {string}      payload.sales_channel
 * @param {string}      payload.payment_method
 * @param {number}      payload.paid_amount
 * @param {number}      payload.discount
 * @param {string|null} payload.note
 * @param {Array}       payload.items - [{ product_id, quantity, sale_price, cost_price }]
 */
export async function createOrder(payload) {
  let {
    customer_id = null,
    created_by,
    sales_channel = 'Trực tiếp',
    payment_method = 'Tiền mặt',
    paid_amount = 0,
    discount = 0,
    note = null,
    delivery_date = null,
    delivery_note = null,
    items = [],
  } = payload;

  // Development fallback for mock user 'u-001'
  if (created_by === 'u-001') {
    const { data: userRecord } = await supabase.from('users').select('id').limit(1).single();
    if (userRecord) created_by = userRecord.id;
    else created_by = null; // Prevent UUID error if users table is empty
  }

  // ① Validate items
  if (!items.length) {
    return { success: false, status: 400, message: 'Đơn hàng phải có ít nhất 1 sản phẩm' };
  }

  for (const item of items) {
    if (!item.product_id || !item.quantity || item.quantity <= 0) {
      return { success: false, status: 400, message: 'Sản phẩm và số lượng không hợp lệ' };
    }
  }

  // ② Validate stock availability
  const productIds = items.map(i => i.product_id);
  const { data: products, error: prodErr } = await supabase
    .from('products')
    .select('id, name, current_stock, cost_price, sale_price')
    .in('id', productIds);

  if (prodErr) return { success: false, status: 500, message: prodErr.message };

  const productMap = Object.fromEntries(products.map(p => [p.id, p]));

  for (const item of items) {
    const product = productMap[item.product_id];
    if (!product) {
      return { success: false, status: 400, message: `Sản phẩm không tồn tại: ${item.product_id}` };
    }
    if (product.current_stock < item.quantity) {
      return {
        success: false,
        status: 400,
        message: `Sản phẩm "${product.name}" không đủ tồn kho. Còn lại: ${product.current_stock}`,
        product_id: item.product_id,
      };
    }
  }

  // ③ Calculate amounts
  const subtotal = items.reduce((sum, item) => {
    return sum + (item.quantity * (item.sale_price ?? productMap[item.product_id].sale_price));
  }, 0);

  const total_amount = subtotal - discount;

  // ④ Determine payment_status
  let payment_status;
  if (paid_amount >= total_amount) payment_status = 'Đã thanh toán';
  else if (paid_amount > 0)       payment_status = 'Thanh toán một phần';
  else                            payment_status = 'Chưa thanh toán';

  // ⑤ Determine initial status
  // If fully paid → auto-complete (trigger handles stock deduction)
  const status = payment_status === 'Đã thanh toán' ? 'Hoàn thành' : 'Đang xử lý';

  // ⑥ Insert order
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      customer_id,
      created_by,
      subtotal,
      discount,
      total_amount,
      paid_amount,
      payment_method,
      payment_status,
      status,
      sales_channel,
      note,
      delivery_date: delivery_date || null,
      delivery_note: delivery_note || null,
      delivery_status: 'pending',
      completed_at: status === 'Hoàn thành' ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (orderErr) return { success: false, status: 500, message: orderErr.message };

  // ⑦ Batch insert order_items
  const orderItems = items.map(item => {
    const sp = item.sale_price ?? productMap[item.product_id].sale_price;
    const cp = item.cost_price ?? productMap[item.product_id].cost_price;
    return {
      order_id: order.id,
      product_id: item.product_id,
      quantity: item.quantity,
      sale_price: sp,
      cost_price: cp,
    };
  });

  const { data: insertedItems, error: itemsErr } = await supabase
    .from('order_items')
    .insert(orderItems)
    .select();

  if (itemsErr) return { success: false, status: 500, message: itemsErr.message };

  // ⑧ Log initial payment if paid_amount > 0
  if (paid_amount > 0) {
    await supabase.from('payment_logs').insert({
      order_id: order.id,
      amount: paid_amount,
      payment_method,
      note: 'Thanh toán khi tạo đơn',
      recorded_by: created_by,
    });
  }

  // ⑨ If status = 'Hoàn thành', the DB trigger fires automatically on INSERT
  //    But our trigger is BEFORE UPDATE, so for auto-complete on INSERT we need
  //    to explicitly update status to trigger it:
  if (status === 'Hoàn thành') {
    await supabase
      .from('orders')
      .update({ status: 'Hoàn thành' })
      .eq('id', order.id);
  }

  // Fetch customer info if exists
  let customer = null;
  if (customer_id) {
    const { data: c } = await supabase
      .from('customers')
      .select('id, full_name, phone, rank')
      .eq('id', customer_id)
      .single();
    customer = c;
  }

  return {
    success: true,
    data: { order, items: insertedItems, customer },
  };
}


/**
 * getOrderById — Lấy chi tiết đơn hàng đầy đủ
 */
export async function getOrderById(orderId) {
  const { data: order, error } = await supabase
    .from('orders')
    .select(`*, customers ( id, full_name, phone, rank )`)
    .eq('id', orderId)
    .single();

  if (error) return { success: false, status: 500, message: error.message };
  if (!order) return { success: false, status: 404, message: 'Không tìm thấy đơn hàng' };

  const { data: items } = await supabase
    .from('order_items')
    .select(`*, products ( id, name, sku, unit, current_stock )`)
    .eq('order_id', orderId);

  const { data: logs } = await supabase
    .from('payment_logs')
    .select()
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  return { success: true, data: { ...order, items: items || [], logs: logs || [] } };
}


/**
 * getOrders — Lấy danh sách đơn hàng (phân trang + lọc)
 *
 * @param {Object} filters
 */
export async function getOrders(filters = {}) {
  const {
    status,
    payment_status,
    sales_channel,
    customer_id,
    created_by,
    date_from,
    date_to,
    search,
    page = 1,
    limit = 20,
  } = filters;

  let query = supabase
    .from('orders')
    .select(`
      *,
      customers!left(id, full_name, phone, rank, address),
      order_items(quantity, sale_price, total, products(name))
    `, { count: 'exact' })
    .order('created_at', { ascending: false });

  // Apply filters
  if (status)          query = query.eq('status', status);
  if (payment_status)  query = query.eq('payment_status', payment_status);
  if (sales_channel)   query = query.eq('sales_channel', sales_channel);
  if (customer_id)     query = query.eq('customer_id', customer_id);
  if (created_by)      query = query.eq('created_by', created_by);
  if (date_from)       query = query.gte('created_at', date_from);
  if (date_to)         query = query.lte('created_at', date_to);

  // Full-text search on order code or customer name
  if (search) {
    query = query.or(`code.ilike.%${search}%,customers.full_name.ilike.%${search}%`);
  }

  // Pagination
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) return { success: false, status: 500, message: error.message };

  return {
    success: true,
    data,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  };
}


/**
 * updateOrderStatus — Cập nhật trạng thái đơn hàng
 *
 * Allowed transitions:
 *   'Đang xử lý' → 'Hoàn thành' ✅
 *   'Đang xử lý' → 'Đã huỷ'     ✅
 *   'Hoàn thành' → anything      ❌
 *   'Đã huỷ'     → anything      ❌
 */
export async function updateOrderStatus(orderId, newStatus) {
  // Get current order
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, status, payment_status')
    .eq('id', orderId)
    .single();

  if (fetchErr || !order) {
    return { success: false, status: 404, message: 'Không tìm thấy đơn hàng' };
  }

  // Validate transitions
  if (order.status === 'Hoàn thành') {
    return { success: false, status: 403, message: 'Không thể thay đổi đơn đã hoàn thành' };
  }
  if (order.status === 'Đã huỷ') {
    return { success: false, status: 403, message: 'Không thể thay đổi đơn đã huỷ' };
  }

  const allowed = ['Hoàn thành', 'Đã huỷ'];
  if (!allowed.includes(newStatus)) {
    return { success: false, status: 400, message: `Trạng thái không hợp lệ. Chỉ chấp nhận: ${allowed.join(', ')}` };
  }

  // Update — trigger handle_order_completed fires for 'Hoàn thành'
  const updateData = { status: newStatus };
  if (newStatus === 'Hoàn thành') {
    updateData.completed_at = new Date().toISOString();
  }

  const { data: updated, error: updateErr } = await supabase
    .from('orders')
    .update(updateData)
    .eq('id', orderId)
    .select()
    .single();

  if (updateErr) return { success: false, status: 500, message: updateErr.message };

  return { success: true, data: updated };
}


/**
 * recordAdditionalPayment — Ghi nhận thanh toán bổ sung (trả công nợ)
 *
 * @param {string} orderId
 * @param {number} amount
 * @param {string} paymentMethod
 * @param {string|null} note
 * @param {string|null} recordedBy - user ID
 */
export async function recordAdditionalPayment(orderId, amount, paymentMethod = 'Tiền mặt', note = null, recordedBy = null) {
  if (!amount || amount <= 0) {
    return { success: false, status: 400, message: 'Số tiền thanh toán phải lớn hơn 0' };
  }

  // Get current order
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, total_amount, paid_amount, payment_status, status')
    .eq('id', orderId)
    .single();

  if (fetchErr || !order) {
    return { success: false, status: 404, message: 'Không tìm thấy đơn hàng' };
  }

  if (order.status === 'Đã huỷ') {
    return { success: false, status: 403, message: 'Không thể thanh toán cho đơn đã huỷ' };
  }

  const newPaid = order.paid_amount + amount;
  if (newPaid > order.total_amount) {
    return {
      success: false,
      status: 400,
      message: `Số tiền vượt quá tổng đơn. Còn thiếu: ${order.total_amount - order.paid_amount} ₫`,
    };
  }

  // Determine new payment_status
  const newPaymentStatus = newPaid >= order.total_amount
    ? 'Đã thanh toán'
    : 'Thanh toán một phần';

  // Update order
  const { data: updated, error: updateErr } = await supabase
    .from('orders')
    .update({
      paid_amount: newPaid,
      payment_status: newPaymentStatus,
    })
    .eq('id', orderId)
    .select()
    .single();

  if (updateErr) return { success: false, status: 500, message: updateErr.message };

  // Insert payment log
  const { data: log, error: logErr } = await supabase
    .from('payment_logs')
    .insert({
      order_id: orderId,
      amount,
      payment_method: paymentMethod,
      note,
      recorded_by: recordedBy,
    })
    .select()
    .single();

  if (logErr) return { success: false, status: 500, message: logErr.message };

  return {
    success: true,
    data: {
      order: updated,
      payment_log: log,
      remaining_debt: order.total_amount - newPaid,
    },
  };
}


/**
 * cancelOrder — Huỷ đơn hàng
 *
 * Chỉ huỷ được đơn 'Đang xử lý'.
 * Đơn 'Hoàn thành' đã trừ kho → không cho huỷ.
 */
export async function cancelOrder(orderId, reason = null) {
  // Get current order
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, status')
    .eq('id', orderId)
    .single();

  if (fetchErr || !order) {
    return { success: false, status: 404, message: 'Không tìm thấy đơn hàng' };
  }

  if (order.status === 'Hoàn thành') {
    return {
      success: false,
      status: 403,
      message: 'Không thể huỷ đơn đã hoàn thành. Kho hàng đã được trừ.',
    };
  }

  if (order.status === 'Đã huỷ') {
    return { success: false, status: 400, message: 'Đơn hàng đã bị huỷ trước đó' };
  }

  // Cancel the order
  const { data: updated, error: updateErr } = await supabase
    .from('orders')
    .update({
      status: 'Đã huỷ',
      cancel_reason: reason,
    })
    .eq('id', orderId)
    .select()
    .single();

  if (updateErr) return { success: false, status: 500, message: updateErr.message };

  return { success: true, data: updated };
}


/**
 * getOrderStats — Thống kê đơn hàng (summary for dashboard)
 *
 * @param {string|null} dateFrom
 * @param {string|null} dateTo
 */
export async function getOrderStats(dateFrom = null, dateTo = null) {
  let query = supabase
    .from('orders')
    .select('status, payment_status, total_amount, paid_amount, debt_amount');

  if (dateFrom) query = query.gte('created_at', dateFrom);
  if (dateTo)   query = query.lte('created_at', dateTo);

  const { data: orders, error } = await query;
  if (error) return { success: false, status: 500, message: error.message };

  const stats = {
    total: orders.length,
    completed: orders.filter(o => o.status === 'Hoàn thành').length,
    pending: orders.filter(o => o.status === 'Đang xử lý').length,
    cancelled: orders.filter(o => o.status === 'Đã huỷ').length,
    totalRevenue: orders.filter(o => o.status === 'Hoàn thành').reduce((s, o) => s + o.total_amount, 0),
    totalPaid: orders.reduce((s, o) => s + o.paid_amount, 0),
    totalDebt: orders.reduce((s, o) => s + (o.debt_amount || 0), 0),
    fullyPaid: orders.filter(o => o.payment_status === 'Đã thanh toán').length,
    partiallyPaid: orders.filter(o => o.payment_status === 'Thanh toán một phần').length,
    unpaid: orders.filter(o => o.payment_status === 'Chưa thanh toán').length,
  };

  return { success: true, data: stats };
}


/**
 * getPaymentLogs — Lịch sử thanh toán cho 1 đơn hàng
 */
export async function getPaymentLogs(orderId) {
  const { data, error } = await supabase
    .from('payment_logs')
    .select(`
      *,
      users:recorded_by(full_name)
    `)
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  if (error) return { success: false, status: 500, message: error.message };

  return { success: true, data };
}
