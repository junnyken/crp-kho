import supabase from '../lib/supabaseClient.js';

// ============================================================
// DASHBOARD KPIs
// ============================================================
export async function getDashboardKPIs(startDate, endDate) {
  const { data, error } = await supabase.rpc('get_dashboard_kpis', {
    p_start: startDate || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
    p_end: endDate || new Date().toISOString().split('T')[0],
  });
  if (error) throw error;
  return data;
}

// ============================================================
// REVENUE CHART
// ============================================================
export async function getRevenueChartData(timeframe = '30d') {
  const { data, error } = await supabase.rpc('get_revenue_chart', {
    p_timeframe: timeframe,
  });
  if (error) throw error;
  return data || [];
}

// ============================================================
// TOP ENTITIES (customers, products, channels, categories, ranks)
// ============================================================
export async function getTopEntities(limit = 10, startDate, endDate) {
  const { data, error } = await supabase.rpc('get_top_entities', {
    p_limit: limit,
    p_start: startDate || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
    p_end: endDate || new Date().toISOString().split('T')[0],
  });
  if (error) throw error;
  return data;
}

// ============================================================
// PROFIT REPORT
// ============================================================
export async function getProfitReport(startDate, endDate) {
  const { data, error } = await supabase.rpc('get_profit_report', {
    p_start: startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    p_end: endDate || new Date().toISOString().split('T')[0],
  });
  if (error) throw error;
  return data;
}

// ============================================================
// INVENTORY STATS (for dashboard donut)
// ============================================================
export async function getInventoryStats() {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, current_stock, min_stock, cost_price, category_id, categories(name)')
    .eq('is_active', true);
  if (error) throw error;

  const products = data || [];
  const totalSKU = products.length;
  const totalValue = products.reduce((s, p) => s + (p.current_stock || 0) * (p.cost_price || 0), 0);
  const lowStock = products.filter(p => p.current_stock > 0 && p.current_stock <= p.min_stock).length;
  const outOfStock = products.filter(p => p.current_stock <= 0).length;
  const healthy = totalSKU - lowStock - outOfStock;

  // Group by category
  const byCategory = {};
  products.forEach(p => {
    const cat = p.categories?.name || 'Khác';
    if (!byCategory[cat]) byCategory[cat] = { name: cat, value: 0, count: 0 };
    byCategory[cat].value += (p.current_stock || 0) * (p.cost_price || 0);
    byCategory[cat].count++;
  });

  return {
    totalSKU,
    totalValue,
    lowStock,
    outOfStock,
    healthy,
    byCategory: Object.values(byCategory).sort((a, b) => b.value - a.value),
  };
}

// ============================================================
// EXPORT HELPERS
// ============================================================
export function formatExportData(type, data) {
  switch (type) {
    case 'revenue':
      return (data || []).map(d => ({
        'Kỳ': d.period,
        'Doanh thu': d.revenue,
        'Lợi nhuận': d.profit,
        'Số đơn': d.orders,
        'TB đơn': d.avg_order,
      }));
    case 'products':
      return (data || []).map(d => ({
        'Sản phẩm': d.name,
        'SKU': d.sku,
        'Đã bán': d.total_sold,
        'Doanh thu': d.total_revenue,
        'Lợi nhuận': d.total_profit,
      }));
    case 'customers':
      return (data || []).map(d => ({
        'Khách hàng': d.full_name,
        'SĐT': d.phone,
        'Hạng': d.rank,
        'Tổng chi': d.total_spent,
        'Số đơn': d.order_count,
      }));
    default:
      return data;
  }
}
