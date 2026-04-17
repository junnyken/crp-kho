import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Profit Report Service
// ═══════════════════════════════════════════════════════════

/**
 * getProfitSummary — KPI cards: revenue, COGS, gross profit, margin
 * Includes comparison with previous period
 */
export async function getProfitSummary(dateFrom, dateTo, channel = null) {
  let query = supabase
    .from('order_items')
    .select(`
      quantity, sale_price, cost_price,
      orders!inner(id, status, created_at, sales_channel, discount, total_amount)
    `)
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', dateFrom)
    .lte('orders.created_at', dateTo);

  if (channel && channel !== 'all') {
    query = query.eq('orders.sales_channel', channel);
  }

  const { data, error } = await query;
  if (error) return { success: false, message: error.message };

  let revenue = 0, cogs = 0, orderIds = new Set();
  for (const item of (data || [])) {
    revenue += item.quantity * item.sale_price;
    cogs += item.quantity * item.cost_price;
    orderIds.add(item.orders.id);
  }
  const grossProfit = revenue - cogs;
  const margin = revenue > 0 ? grossProfit / revenue : 0;

  // Previous period comparison
  const periodMs = new Date(dateTo).getTime() - new Date(dateFrom).getTime();
  const prevFrom = new Date(new Date(dateFrom).getTime() - periodMs).toISOString();
  const prevTo = dateFrom;

  let prevQuery = supabase
    .from('order_items')
    .select('quantity, sale_price, cost_price, orders!inner(id, status, created_at, sales_channel)')
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', prevFrom)
    .lte('orders.created_at', prevTo);

  if (channel && channel !== 'all') {
    prevQuery = prevQuery.eq('orders.sales_channel', channel);
  }

  const { data: prevData } = await prevQuery;
  let prevRevenue = 0, prevCogs = 0;
  for (const item of (prevData || [])) {
    prevRevenue += item.quantity * item.sale_price;
    prevCogs += item.quantity * item.cost_price;
  }
  const prevProfit = prevRevenue - prevCogs;
  const prevMargin = prevRevenue > 0 ? prevProfit / prevRevenue : 0;

  return {
    success: true,
    data: {
      revenue, cogs, grossProfit, margin,
      orderCount: orderIds.size,
      prevRevenue, prevCogs, prevProfit, prevMargin,
      revenueChange: prevRevenue > 0 ? (revenue - prevRevenue) / prevRevenue : 0,
      profitChange: prevProfit > 0 ? (grossProfit - prevProfit) / prevProfit : 0,
    },
  };
}


/**
 * getDailyProfitData — Time series for line/area chart
 */
export async function getDailyProfitData(dateFrom, dateTo, channel = null) {
  let query = supabase
    .from('order_items')
    .select('quantity, sale_price, cost_price, orders!inner(id, status, created_at, sales_channel)')
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', dateFrom)
    .lte('orders.created_at', dateTo);

  if (channel && channel !== 'all') {
    query = query.eq('orders.sales_channel', channel);
  }

  const { data, error } = await query;
  if (error) return { success: false, message: error.message };

  const dayMap = {};
  for (const item of (data || [])) {
    const day = item.orders.created_at.substring(0, 10);
    if (!dayMap[day]) dayMap[day] = { date: day, revenue: 0, cogs: 0, profit: 0 };
    const rev = item.quantity * item.sale_price;
    const cost = item.quantity * item.cost_price;
    dayMap[day].revenue += rev;
    dayMap[day].cogs += cost;
    dayMap[day].profit += rev - cost;
  }

  const sorted = Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date));
  return { success: true, data: sorted };
}


/**
 * getCategoryMargins — Margin by product category for horizontal bar chart
 */
export async function getCategoryMargins(dateFrom, dateTo) {
  const { data, error } = await supabase
    .from('order_items')
    .select(`
      quantity, sale_price, cost_price,
      products!inner(category_id, categories(id, name)),
      orders!inner(id, status, created_at)
    `)
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', dateFrom)
    .lte('orders.created_at', dateTo);

  if (error) return { success: false, message: error.message };

  const catMap = {};
  for (const item of (data || [])) {
    const catName = item.products?.categories?.name || 'Chưa phân loại';
    const catId = item.products?.category_id || 'unknown';
    if (!catMap[catId]) catMap[catId] = { name: catName, revenue: 0, cogs: 0 };
    catMap[catId].revenue += item.quantity * item.sale_price;
    catMap[catId].cogs += item.quantity * item.cost_price;
  }

  const result = Object.values(catMap).map(c => ({
    name: c.name,
    revenue: c.revenue,
    cogs: c.cogs,
    profit: c.revenue - c.cogs,
    margin: c.revenue > 0 ? (c.revenue - c.cogs) / c.revenue : 0,
  })).sort((a, b) => b.margin - a.margin);

  return { success: true, data: result };
}


/**
 * getProductProfitTable — Per-product profit breakdown
 */
export async function getProductProfitTable(dateFrom, dateTo, channel = null) {
  let query = supabase
    .from('order_items')
    .select(`
      quantity, sale_price, cost_price,
      products!inner(id, name, sku, categories(name)),
      orders!inner(id, status, created_at, sales_channel)
    `)
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', dateFrom)
    .lte('orders.created_at', dateTo);

  if (channel && channel !== 'all') {
    query = query.eq('orders.sales_channel', channel);
  }

  const { data, error } = await query;
  if (error) return { success: false, message: error.message };

  const prodMap = {};
  for (const item of (data || [])) {
    const pid = item.products.id;
    if (!prodMap[pid]) {
      prodMap[pid] = {
        id: pid,
        name: item.products.name,
        sku: item.products.sku,
        category: item.products.categories?.name || '—',
        quantitySold: 0,
        revenue: 0,
        cogs: 0,
        profit: 0,
        margin: 0,
      };
    }
    prodMap[pid].quantitySold += item.quantity;
    prodMap[pid].revenue += item.quantity * item.sale_price;
    prodMap[pid].cogs += item.quantity * item.cost_price;
  }

  const result = Object.values(prodMap).map(p => ({
    ...p,
    profit: p.revenue - p.cogs,
    margin: p.revenue > 0 ? (p.revenue - p.cogs) / p.revenue : 0,
  })).sort((a, b) => b.profit - a.profit);

  return { success: true, data: result };
}
