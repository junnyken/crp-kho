import supabase from '../lib/supabaseClient.js';

export async function openShift(cashierId: string, openingCash: number) {
  const { data, error } = await supabase
    .from('shifts')
    .insert({
      cashier_id: cashierId,
      opening_cash: openingCash,
      status: 'open',
    })
    .select()
    .single();

  if (error) return { success: false, message: error.message };
  return { success: true, data };
}

export async function closeShift(shiftId: string, closingCash: number, totalSales: number, totalOrders: number) {
  const { data, error } = await supabase
    .from('shifts')
    .update({
      closed_at: new Date().toISOString(),
      closing_cash: closingCash,
      total_sales: totalSales,
      total_orders: totalOrders,
      status: 'closed',
    })
    .eq('id', shiftId)
    .select()
    .single();

  if (error) return { success: false, message: error.message };
  return { success: true, data };
}

export async function getCurrentShift(cashierId: string) {
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('cashier_id', cashierId)
    .eq('status', 'open')
    .order('opened_at', { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== 'PGRST116') return { success: false, message: error.message };
  return { success: true, data: data || null };
}
