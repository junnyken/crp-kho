// ═══════════════════════════════════════════════════════════
// StockMate Pro — Profit Calculator Engine (Enhanced)
// ═══════════════════════════════════════════════════════════

export interface ChannelCost {
  adRate: number;       // e.g. 0.15 = 15%
  platformFee: number;  // e.g. 0.03 = 3%
}

export interface OtherCost {
  name: string;
  amount: number;
}

export interface CostConfig {
  staffCostPerMonth: number;
  ordersPerMonth: number;
  packagingCost: number;
  returnRate: number;
  returnShippingCost: number;
  otherCosts: OtherCost[];
  channels: {
    facebook: ChannelCost;
    zalo: ChannelCost;
    shopee: ChannelCost;
    website: ChannelCost;
  };
  // ─── New toggles ───
  paymentFeeEnabled: boolean;
  paymentFeeRate: number;       // 0.011 = 1.1%
  wastageEnabled: boolean;
  wastageRate: number;          // 0.02 = 2%
  voucherEnabled: boolean;
  voucherDiscount: number;      // 0.05 = 5%
  voucherFrequency: number;     // 0.30 = 30% of orders
  taxEnabled: boolean;
  taxRate: number;              // 0.005 = 0.5%
}

export type ChannelKey = keyof CostConfig['channels'];

export const CHANNEL_LABELS: Record<ChannelKey, { label: string; emoji: string; color: string }> = {
  facebook: { label: 'Facebook', emoji: '🔵', color: 'text-blue-400' },
  zalo:     { label: 'Zalo',     emoji: '🟢', color: 'text-green-400' },
  shopee:   { label: 'Shopee',   emoji: '🟠', color: 'text-orange-400' },
  website:  { label: 'Website',  emoji: '🌐', color: 'text-cyan-400' },
};

export const DEFAULT_CONFIG: CostConfig = {
  staffCostPerMonth: 4000000,
  ordersPerMonth: 100,
  packagingCost: 5000,
  returnRate: 0.05,
  returnShippingCost: 15000,
  otherCosts: [],
  channels: {
    facebook: { adRate: 0.15, platformFee: 0 },
    zalo:     { adRate: 0.10, platformFee: 0 },
    shopee:   { adRate: 0.10, platformFee: 0.03 },
    website:  { adRate: 0.08, platformFee: 0 },
  },
  paymentFeeEnabled: false,
  paymentFeeRate: 0.011,
  wastageEnabled: false,
  wastageRate: 0.02,
  voucherEnabled: false,
  voucherDiscount: 0.05,
  voucherFrequency: 0.30,
  taxEnabled: false,
  taxRate: 0.005,
};

// ─── Effective cost price (with wastage) ──────────────────

export function effectiveCostPrice(costPrice: number, config: CostConfig): number {
  if (!config.wastageEnabled || config.wastageRate <= 0) return costPrice;
  // wastage increases effective cost: cost / (1 - wastageRate)
  return costPrice / (1 - config.wastageRate);
}

export function wastageCost(costPrice: number, config: CostConfig): number {
  return effectiveCostPrice(costPrice, config) - costPrice;
}

// ─── Effective voucher rate ───────────────────────────────

export function effectiveVoucherRate(config: CostConfig): number {
  if (!config.voucherEnabled) return 0;
  return config.voucherDiscount * config.voucherFrequency;
}

// ─── Total %-based rate on sale price ─────────────────────

export function totalPercentRate(channel: ChannelKey, config: CostConfig): number {
  const ch = config.channels[channel];
  let rate = ch.adRate + ch.platformFee;
  if (config.paymentFeeEnabled) rate += config.paymentFeeRate;
  if (config.voucherEnabled) rate += effectiveVoucherRate(config);
  if (config.taxEnabled) rate += config.taxRate;
  return rate;
}

// ─── Fixed cost per order ─────────────────────────────────

export function fixedCostPerOrder(config: CostConfig): number {
  const returnCostPerOrder = config.returnRate * config.returnShippingCost;
  const otherPerOrder = config.ordersPerMonth > 0
    ? config.otherCosts.reduce((s, c) => s + c.amount, 0) / config.ordersPerMonth : 0;
  return config.packagingCost + returnCostPerOrder + otherPerOrder;
}

export function fixedCostBreakdown(config: CostConfig) {
  const returnCost = config.returnRate * config.returnShippingCost;
  const otherPerOrder = config.ordersPerMonth > 0
    ? config.otherCosts.reduce((s, c) => s + c.amount, 0) / config.ordersPerMonth : 0;
  const total = config.packagingCost + returnCost + otherPerOrder;
  return { packagingCost: config.packagingCost, returnCost, otherPerOrder, total };
}

// ─── Breakdown interface ──────────────────────────────────

export interface CostBreakdown {
  costPrice: number;
  wastageCost: number;
  adsCost: number;
  platformFee: number;
  packagingCost: number;
  returnCost: number;
  otherCost: number;
  paymentFee: number;
  voucherCost: number;
  taxCost: number;
  profit: number;
}

// ─── Tab A: Calculate minimum selling price ───────────────

export interface PriceResult {
  minPrice: number;
  breakdown: CostBreakdown;
  actualMargin: number;
  error?: string;
}

export function calculateMinPrice(
  costPrice: number,
  channel: ChannelKey,
  targetMargin: number,
  config: CostConfig,
): PriceResult {
  const effCost = effectiveCostPrice(costPrice, config);
  const fixed = fixedCostPerOrder(config);
  const pctRate = totalPercentRate(channel, config);
  const denominator = 1 - pctRate - targetMargin;

  const emptyBreakdown: CostBreakdown = {
    costPrice, wastageCost: 0, adsCost: 0, platformFee: 0,
    packagingCost: 0, returnCost: 0, otherCost: 0,
    paymentFee: 0, voucherCost: 0, taxCost: 0, profit: 0,
  };

  if (denominator <= 0) {
    return { minPrice: 0, breakdown: emptyBreakdown, actualMargin: 0, error: 'Chi phí + lợi nhuận mục tiêu vượt quá 100%' };
  }

  const rawPrice = (effCost + fixed) / denominator;
  const minPrice = Math.ceil(rawPrice / 1000) * 1000;
  const ch = config.channels[channel];

  const breakdown = buildBreakdown(costPrice, minPrice, channel, config);
  breakdown.profit = minPrice - sumCosts(breakdown);

  return {
    minPrice,
    breakdown,
    actualMargin: minPrice > 0 ? breakdown.profit / minPrice : 0,
  };
}

// Helper: Calculate price at specific margin
export function calculatePriceAtMargin(
  costPrice: number,
  channel: ChannelKey,
  margin: number,
  config: CostConfig,
): number {
  const effCost = effectiveCostPrice(costPrice, config);
  const fixed = fixedCostPerOrder(config);
  const pctRate = totalPercentRate(channel, config);
  const denom = 1 - pctRate - margin;
  if (denom <= 0) return 0;
  return Math.ceil(((effCost + fixed) / denom) / 1000) * 1000;
}

// ─── Tab B: Calculate profit/loss from selling price ──────

export interface ProfitResult {
  profit: number;
  margin: number;
  totalCost: number;
  breakdown: CostBreakdown;
  status: 'profit' | 'low' | 'loss';
  recommendedPrice: number;
}

export function calculateProfit(
  costPrice: number,
  salePrice: number,
  channel: ChannelKey,
  config: CostConfig,
): ProfitResult {
  const breakdown = buildBreakdown(costPrice, salePrice, channel, config);
  const totalCost = sumCosts(breakdown);
  const profit = salePrice - totalCost;
  breakdown.profit = profit;
  const margin = salePrice > 0 ? profit / salePrice : 0;

  let status: ProfitResult['status'] = 'profit';
  if (margin < 0.10) status = 'loss';
  else if (margin < 0.30) status = 'low';

  const recommendedPrice = calculatePriceAtMargin(costPrice, channel, 0.30, config);

  return { profit, margin, totalCost, status, recommendedPrice, breakdown };
}

// ─── Shared breakdown builder ─────────────────────────────

function buildBreakdown(
  costPrice: number,
  salePrice: number,
  channel: ChannelKey,
  config: CostConfig,
): CostBreakdown {
  const ch = config.channels[channel];
  const effCost = effectiveCostPrice(costPrice, config);
  const wCost = effCost - costPrice;
  const returnCost = config.returnRate * config.returnShippingCost;
  const otherCost = config.ordersPerMonth > 0
    ? config.otherCosts.reduce((s, c) => s + c.amount, 0) / config.ordersPerMonth : 0;

  return {
    costPrice,
    wastageCost: wCost,
    adsCost: salePrice * ch.adRate,
    platformFee: salePrice * ch.platformFee,
    packagingCost: config.packagingCost,
    returnCost,
    otherCost,
    paymentFee: config.paymentFeeEnabled ? salePrice * config.paymentFeeRate : 0,
    voucherCost: config.voucherEnabled ? salePrice * effectiveVoucherRate(config) : 0,
    taxCost: config.taxEnabled ? salePrice * config.taxRate : 0,
    profit: 0,
  };
}

function sumCosts(b: CostBreakdown): number {
  return b.costPrice + b.wastageCost + b.adsCost + b.platformFee +
    b.packagingCost + b.returnCost + b.otherCost +
    b.paymentFee + b.voucherCost + b.taxCost;
}

// ─── Channel comparison ───────────────────────────────────

export function compareChannels(costPrice: number, salePrice: number, config: CostConfig) {
  const channels: ChannelKey[] = ['facebook', 'zalo', 'shopee', 'website'];
  const results = channels.map(ch => ({
    channel: ch,
    ...calculateProfit(costPrice, salePrice, ch, config),
  }));
  const best = results.reduce((a, b) => a.margin > b.margin ? a : b);
  return { results, bestChannel: best.channel };
}

// ─── AI Insight Engine (rule-based) ───────────────────────

export interface InsightItem {
  icon: string;
  type: 'warning' | 'info' | 'success' | 'danger';
  title: string;
  body: string;
}

export function generateInsights(
  costPrice: number,
  salePrice: number,
  channel: ChannelKey,
  config: CostConfig,
  result: ProfitResult,
): InsightItem[] {
  const insights: InsightItem[] = [];
  const margin = result.margin;
  const rec = result.recommendedPrice;

  // Rule 1: Margin quá thấp
  if (margin > 0 && margin < 0.20) {
    insights.push({
      icon: '⚠️', type: 'warning', title: `Margin ${formatPercent(margin)} khá thấp`,
      body: `Chi phí ads biến động có thể ăn hết lợi nhuận. Gợi ý: tăng giá lên ${formatVND(rec)} để đạt 30%, hoặc giảm chi phí đóng gói/hoàn hàng.`,
    });
  }

  // Rule 2: Shopee margin thấp
  if (channel === 'shopee' && margin < 0.25) {
    const webResult = calculateProfit(costPrice, salePrice, 'website', config);
    const diff = ((webResult.margin - margin) * 100).toFixed(1);
    insights.push({
      icon: '📊', type: 'info', title: 'Shopee phí sàn cao',
      body: `Shopee có phí sàn 3% + thường yêu cầu Flash Sale. Margin thực tế có thể thấp hơn ${formatPercent(margin - 0.05)}. Bán qua Website/Zalo sẽ lợi hơn ${diff}%.`,
    });
  }

  // Rule 3: Giá vốn cao
  if (salePrice > 0 && costPrice / salePrice > 0.60) {
    const pct = ((costPrice / salePrice) * 100).toFixed(0);
    const gap = Math.round(costPrice / 0.50 - salePrice);
    insights.push({
      icon: '💡', type: 'info', title: `Giá vốn chiếm ${pct}% giá bán`,
      body: `Mục tiêu giá vốn ≤ 50% giá bán. Đàm phán lại NCC hoặc tăng giá bán thêm ${formatVND(gap > 0 ? gap : 0)}.`,
    });
  }

  // Rule 4: Hoàn hàng cao
  if (config.returnRate > 0.10) {
    const rPct = (config.returnRate * 100).toFixed(0);
    const rCost = config.returnRate * config.returnShippingCost;
    insights.push({
      icon: '🔄', type: 'warning', title: `Tỷ lệ hoàn hàng ${rPct}% cao`,
      body: `Hoàn hàng ${rPct}% = mất ${formatVND(rCost)}/đơn. Cải thiện mô tả sản phẩm và ảnh để giảm kỳ vọng sai của khách.`,
    });
  }

  // Rule 5: Margin lý tưởng
  if (margin >= 0.40) {
    const headroom = ((margin - 0.30) * 100).toFixed(0);
    insights.push({
      icon: '✅', type: 'success', title: `Margin ${formatPercent(margin)} rất tốt!`,
      body: `Sản phẩm này có thể chạy ads mạnh hơn. Ngân sách ads tăng thêm ${headroom}% mà margin vẫn ≥ 30%.`,
    });
  }

  // Rule 6: Bán lỗ
  if (margin < 0) {
    insights.push({
      icon: '❌', type: 'danger', title: 'Đang bán LỖ!',
      body: `Mỗi đơn lỗ ${formatVND(Math.abs(result.profit))}. Cần bán ít nhất ${formatVND(rec)} để hoà vốn (margin 30%).`,
    });
  }

  return insights;
}

// ─── Format helpers ───────────────────────────────────────

export function formatVND(n: number): string {
  if (isNaN(n)) return '0₫';
  return n.toLocaleString('vi-VN') + '₫';
}

export function formatPercent(n: number): string {
  return (n * 100).toFixed(1) + '%';
}
