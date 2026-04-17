import supabase from '../lib/supabaseClient.js';

// ═══════════════════════════════════════════════════════════
// StockMate Pro — Channel Report Service
// ═══════════════════════════════════════════════════════════

const CHANNELS = ['Facebook', 'Zalo', 'Shopee', 'Website'];
const CHANNEL_COLORS = { Facebook: '#3b82f6', Zalo: '#06b6d4', Shopee: '#f97316', Website: '#a855f7' };
const CHANNEL_EMOJI = { Facebook: '🔵', Zalo: '🟢', Shopee: '🟠', Website: '🟣' };

/**
 * getChannelPerformance — per-channel KPIs
 */
export async function getChannelPerformance(dateFrom, dateTo) {
  const { data, error } = await supabase
    .from('order_items')
    .select(`
      quantity, sale_price, cost_price,
      orders!inner(id, status, created_at, sales_channel, total_amount, discount),
      products!inner(id, name)
    `)
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', dateFrom)
    .lte('orders.created_at', dateTo);

  if (error) return { success: false, message: error.message };

  const chanMap = {};
  for (const ch of CHANNELS) {
    chanMap[ch] = { channel: ch, color: CHANNEL_COLORS[ch], emoji: CHANNEL_EMOJI[ch], revenue: 0, cogs: 0, orderIds: new Set(), productSales: {} };
  }

  for (const item of (data || [])) {
    const ch = item.orders.sales_channel;
    if (!chanMap[ch]) continue;
    const rev = item.quantity * item.sale_price;
    const cost = item.quantity * item.cost_price;
    chanMap[ch].revenue += rev;
    chanMap[ch].cogs += cost;
    chanMap[ch].orderIds.add(item.orders.id);
    const pName = item.products.name;
    chanMap[ch].productSales[pName] = (chanMap[ch].productSales[pName] || 0) + rev;
  }

  const result = CHANNELS.map(ch => {
    const c = chanMap[ch];
    const orders = c.orderIds.size;
    const profit = c.revenue - c.cogs;
    const margin = c.revenue > 0 ? profit / c.revenue : 0;
    const aov = orders > 0 ? c.revenue / orders : 0;
    const topProduct = Object.entries(c.productSales).sort((a, b) => b[1] - a[1])[0];
    return {
      channel: ch, color: c.color, emoji: c.emoji,
      revenue: c.revenue, cogs: c.cogs, profit, margin,
      orders, aov,
      topProduct: topProduct ? topProduct[0] : '—',
    };
  });

  const totalRevenue = result.reduce((s, c) => s + c.revenue, 0);
  return { success: true, data: { channels: result, totalRevenue } };
}


/**
 * getChannelTrend — daily revenue per channel (30 days)
 */
export async function getChannelTrend(dateFrom, dateTo) {
  const { data, error } = await supabase
    .from('order_items')
    .select('quantity, sale_price, orders!inner(id, status, created_at, sales_channel)')
    .eq('orders.status', 'Hoàn thành')
    .gte('orders.created_at', dateFrom)
    .lte('orders.created_at', dateTo);

  if (error) return { success: false, message: error.message };

  const dayMap = {};
  for (const item of (data || [])) {
    const day = item.orders.created_at.substring(0, 10);
    const ch = item.orders.sales_channel;
    if (!dayMap[day]) dayMap[day] = { date: day };
    dayMap[day][ch] = (dayMap[day][ch] || 0) + item.quantity * item.sale_price;
  }

  return { success: true, data: Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date)) };
}


/**
 * generateChannelRecommendations — rule-based
 */
export function generateChannelRecommendations(channels, targetMargin = 0.30) {
  const recs = [];
  const best = [...channels].sort((a, b) => b.margin - a.margin)[0];
  const worst = [...channels].sort((a, b) => a.margin - b.margin)[0];

  for (const ch of channels) {
    if (ch.revenue === 0) {
      recs.push({ channel: ch.channel, icon: '⚪', text: `${ch.channel}: Chưa có doanh thu. Nên bắt đầu bán trên kênh này.`, type: 'info' });
      continue;
    }
    if (ch.margin < targetMargin) {
      const gap = ((targetMargin - ch.margin) * 100).toFixed(1);
      recs.push({ channel: ch.channel, icon: '⚠️', text: `${ch.channel}: Margin ${(ch.margin * 100).toFixed(1)}% < mục tiêu ${(targetMargin * 100).toFixed(0)}%. Gợi ý: giảm chi phí ads hoặc tăng giá bán thêm ${gap}%`, type: 'warning' });
    } else {
      recs.push({ channel: ch.channel, icon: '🟢', text: `${ch.channel}: Kênh hiệu quả (margin ${(ch.margin * 100).toFixed(1)}%). Nên tăng volume bán trên kênh này.`, type: 'success' });
    }
  }

  if (best && best.channel !== worst?.channel && best.revenue > 0) {
    recs.push({ channel: 'overall', icon: '💡', text: `${best.channel} là kênh hiệu quả nhất (margin ${(best.margin * 100).toFixed(1)}%). Ưu tiên phân bổ sản phẩm margin cao cho kênh này.`, type: 'tip' });
  }

  return recs;
}

export { CHANNELS, CHANNEL_COLORS, CHANNEL_EMOJI };
