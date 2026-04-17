import supabase from '../lib/supabaseClient.js';

export async function createBatch(payload: any) {
  const { data, error } = await supabase
    .from('product_batches')
    .insert(payload)
    .select()
    .single();

  if (error) return { success: false, message: error.message };
  return { success: true, data };
}

export async function getExpiringBatches(days: number = 30) {
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + days);
  
  const { data, error } = await supabase
    .from('product_batches')
    .select(`*, products(name, sku, current_stock, unit)`)
    .lte('expired_at', targetDate.toISOString())
    .neq('status', 'consumed')
    .order('expired_at', { ascending: true });

  if (error) return { success: false, message: error.message };
  return { success: true, data };
}

export async function getBatches(productId: string) {
  const { data, error } = await supabase
    .from('product_batches')
    .select('*')
    .eq('product_id', productId)
    .order('expired_at', { ascending: true });

  if (error) return { success: false, message: error.message };
  return { success: true, data };
}
