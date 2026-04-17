import supabase from '../lib/supabaseClient.js';

export async function createPOSOrder(payload: any) {
  let {
    customer_id = null,
    created_by,
    sales_channel = 'Trực tiếp',
    payment_method = 'Tiền mặt',
    paid_amount = 0,
    cash_received = null,
    change_amount = null,
    order_type = 'retail',
    shift_id = null,
    discount = 0,
    note = null,
    items = [],
  } = payload;

  if (created_by === 'u-001') {
    const { data: userRecord } = await supabase.from('users').select('id').limit(1).single();
    if (userRecord) created_by = userRecord.id;
    else created_by = null;
  }

  if (!items.length) {
    return { success: false, status: 400, message: 'Đơn hàng phải có ít nhất 1 sản phẩm' };
  }

  // Calculate totals
  const subtotal = items.reduce((sum: number, item: any) => sum + (item.quantity * item.sale_price), 0);
  const total_amount = Math.max(subtotal - discount, 0);

  let payment_status = 'Chưa thanh toán';
  if (paid_amount >= total_amount) payment_status = 'Đã thanh toán';
  else if (paid_amount > 0) payment_status = 'Thanh toán một phần';

  const status = payment_status === 'Đã thanh toán' ? 'Hoàn thành' : 'Đang xử lý';

  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      customer_id,
      created_by,
      subtotal,
      discount,
      total_amount,
      paid_amount,
      cash_received,
      change_amount,
      order_type,
      shift_id,
      payment_method,
      payment_status,
      status,
      sales_channel,
      note,
      completed_at: status === 'Hoàn thành' ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (orderErr) return { success: false, status: 500, message: orderErr.message };

  const orderItems = items.map((item: any) => ({
    order_id: order.id,
    product_id: item.product_id,
    quantity: item.quantity,
    sale_price: item.sale_price,
    cost_price: item.cost_price,
  }));

  const { data: insertedItems, error: itemsErr } = await supabase
    .from('order_items')
    .insert(orderItems)
    .select();

  if (itemsErr) return { success: false, status: 500, message: itemsErr.message };

  if (paid_amount > 0) {
    await supabase.from('payment_logs').insert({
      order_id: order.id,
      amount: paid_amount,
      payment_method,
      note: 'Thanh toán POS',
      recorded_by: created_by,
    });
  }

  if (status === 'Hoàn thành') {
    await supabase.from('orders').update({ status: 'Hoàn thành' }).eq('id', order.id);
  }

  return { success: true, data: { order, items: insertedItems } };
}
