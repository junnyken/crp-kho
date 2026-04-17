import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Reorder Alert Service
// ═══════════════════════════════════════════════════════════

/**
 * getReorderList — products needing restock with avg daily sales
 */
export async function getReorderList() {
  // 1. Get products with low/out-of-stock
  const { data: products, error } = await supabase
    .from('products')
    .select(`
      id, name, sku, unit, current_stock, min_stock, cost_price,
      categories(id, name),
      suppliers:supplier_id(id, name, phone)
    `)
    .eq('is_active', true)
    .order('current_stock', { ascending: true });

  if (error) return { success: false, message: error.message };

  // 2. Get order_items from last 30 days for avg daily sales
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data: orderItems } = await supabase
    .from('order_items')
    .select('product_id, quantity, orders!inner(status, created_at)')
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', since);

  // Build sales map
  const salesMap = {};
  for (const item of (orderItems || [])) {
    salesMap[item.product_id] = (salesMap[item.product_id] || 0) + item.quantity;
  }

  // 3. Process
  const result = (products || [])
    .filter(p => p.current_stock <= (p.min_stock || 0) * 1.5)
    .map(p => {
      const totalSold30d = salesMap[p.id] || 0;
      const avgDaily = totalSold30d / 30;
      const daysUntilEmpty = avgDaily > 0 ? Math.floor(p.current_stock / avgDaily) : p.current_stock > 0 ? 999 : 0;
      const suggestedQty = Math.max(Math.ceil(avgDaily * 30) - p.current_stock, p.min_stock - p.current_stock, 0);
      const deficit = Math.max((p.min_stock || 0) - p.current_stock, 0);

      let status = 'low';
      if (p.current_stock === 0) status = 'out';
      else if (p.current_stock <= (p.min_stock || 0)) status = 'critical';

      return {
        ...p,
        category: p.categories?.name || '—',
        supplier: p.suppliers?.name || '—',
        supplierPhone: p.suppliers?.phone || '',
        supplierId: p.suppliers?.id || null,
        totalSold30d,
        avgDaily: Math.round(avgDaily * 10) / 10,
        daysUntilEmpty,
        suggestedQty: Math.max(suggestedQty, 1),
        deficit,
        status,
      };
    });

  return { success: true, data: result };
}
