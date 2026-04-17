// ═══════════════════════════════════════════════════════════
// StockMate Pro — Combo Calculator Engine
// ═══════════════════════════════════════════════════════════

import {
  CostConfig, ChannelKey, CHANNEL_LABELS,
  totalPercentRate, effectiveCostPrice,
  calculateMinPrice, formatVND, formatPercent,
} from './profitCalculator';

// ─── Interfaces ───────────────────────────────────────────

export interface ComboItem {
  id?: string;
  name: string;
  costPrice: number;
  quantity: number;
}

export interface ComboConfig {
  name: string;
  items: ComboItem[];
  channel: ChannelKey;
  targetMargin: number;
  packagingCost: number; // override for combo
}

export interface ComboBreakdown {
  totalCost: number;
  adsCost: number;
  platformFee: number;
  packagingCost: number;
  returnCost: number;
  paymentFee: number;
  voucherCost: number;
  taxCost: number;
  profit: number;
}

export interface ComboResult {
  totalCost: number;
  minPrice: number;
  breakdown: ComboBreakdown;
  actualMargin: number;
  error?: string;
}

export interface RetailVsCombo {
  retailTotal: number;
  retailAds: number;
  retailPackaging: number;
  retailReturn: number;
  retailProfit: number;
  retailMargin: number;
  comboPrice: number;
  comboAds: number;
  comboPackaging: number;
  comboReturn: number;
  comboProfit: number;
  comboMargin: number;
}

export interface DiscountAnalysis {
  retailTotal: number;
  comboPrice: number;
  savings: number;
  savingsPct: number;
  zone: 'low' | 'good' | 'attractive' | 'danger';
  zoneLabel: string;
}

export interface ComboInsight {
  icon: string;
  text: string;
}

export interface ComboPriceSuggestion {
  label: string;
  price: number;
  margin: number;
  note: string;
  highlight?: boolean;
}

// ─── Core: Calculate combo minimum price ──────────────────

export function calculateComboPrice(
  combo: ComboConfig,
  globalConfig: CostConfig,
): ComboResult {
  const totalCost = combo.items.reduce((s, item) => {
    const eff = effectiveCostPrice(item.costPrice, globalConfig);
    return s + eff * item.quantity;
  }, 0);

  const fixedCost = combo.packagingCost + globalConfig.returnRate * globalConfig.returnShippingCost;
  const pctRate = totalPercentRate(combo.channel, globalConfig);
  const denominator = 1 - pctRate - combo.targetMargin;

  if (denominator <= 0) {
    return {
      totalCost, minPrice: 0, actualMargin: 0,
      breakdown: { totalCost, adsCost: 0, platformFee: 0, packagingCost: 0, returnCost: 0, paymentFee: 0, voucherCost: 0, taxCost: 0, profit: 0 },
      error: 'Chi phí + lợi nhuận mục tiêu vượt quá 100%',
    };
  }

  const rawPrice = (totalCost + fixedCost) / denominator;
  const minPrice = Math.ceil(rawPrice / 1000) * 1000;

  const ch = globalConfig.channels[combo.channel];
  const breakdown: ComboBreakdown = {
    totalCost,
    adsCost: minPrice * ch.adRate,
    platformFee: minPrice * ch.platformFee,
    packagingCost: combo.packagingCost,
    returnCost: globalConfig.returnRate * globalConfig.returnShippingCost,
    paymentFee: globalConfig.paymentFeeEnabled ? minPrice * globalConfig.paymentFeeRate : 0,
    voucherCost: globalConfig.voucherEnabled ? minPrice * (globalConfig.voucherDiscount * globalConfig.voucherFrequency) : 0,
    taxCost: globalConfig.taxEnabled ? minPrice * globalConfig.taxRate : 0,
    profit: 0,
  };
  const allCosts = breakdown.totalCost + breakdown.adsCost + breakdown.platformFee +
    breakdown.packagingCost + breakdown.returnCost + breakdown.paymentFee +
    breakdown.voucherCost + breakdown.taxCost;
  breakdown.profit = minPrice - allCosts;

  return {
    totalCost,
    minPrice,
    breakdown,
    actualMargin: minPrice > 0 ? breakdown.profit / minPrice : 0,
  };
}

// ─── Retail vs Combo comparison ───────────────────────────

export function calculateRetailComparison(
  combo: ComboConfig,
  globalConfig: CostConfig,
  comboPrice: number,
): RetailVsCombo {
  const ch = globalConfig.channels[combo.channel];
  const totalQty = combo.items.reduce((s, i) => s + i.quantity, 0);

  // Retail: each item sold individually
  let retailTotal = 0;
  combo.items.forEach(item => {
    const result = calculateMinPrice(item.costPrice, combo.channel, combo.targetMargin, globalConfig);
    retailTotal += result.minPrice * item.quantity;
  });

  const retailAds = retailTotal * ch.adRate;
  const retailPackaging = globalConfig.packagingCost * totalQty;
  const retailReturn = globalConfig.returnRate * globalConfig.returnShippingCost * totalQty;
  const retailCost = combo.items.reduce((s, i) => s + effectiveCostPrice(i.costPrice, globalConfig) * i.quantity, 0);
  const retailProfit = retailTotal - retailCost - retailAds - retailTotal * ch.platformFee - retailPackaging - retailReturn;
  const retailMargin = retailTotal > 0 ? retailProfit / retailTotal : 0;

  // Combo
  const comboAds = comboPrice * ch.adRate;
  const comboPackaging = combo.packagingCost;
  const comboReturn = globalConfig.returnRate * globalConfig.returnShippingCost;
  const comboCost = combo.items.reduce((s, i) => s + effectiveCostPrice(i.costPrice, globalConfig) * i.quantity, 0);
  const comboProfit = comboPrice - comboCost - comboAds - comboPrice * ch.platformFee - comboPackaging - comboReturn;
  const comboMargin = comboPrice > 0 ? comboProfit / comboPrice : 0;

  return {
    retailTotal, retailAds, retailPackaging, retailReturn, retailProfit, retailMargin,
    comboPrice, comboAds, comboPackaging, comboReturn, comboProfit, comboMargin,
  };
}

// ─── Discount analysis ────────────────────────────────────

export function calculateDiscountAnalysis(
  retailTotal: number,
  comboPrice: number,
): DiscountAnalysis {
  const savings = retailTotal - comboPrice;
  const savingsPct = retailTotal > 0 ? (savings / retailTotal) * 100 : 0;

  let zone: DiscountAnalysis['zone'] = 'low';
  let zoneLabel = 'Ít hấp dẫn';
  if (savingsPct >= 25) { zone = 'danger'; zoneLabel = 'Cẩn thận — có thể lỗ'; }
  else if (savingsPct >= 15) { zone = 'attractive'; zoneLabel = 'Hấp dẫn nhưng giảm margin'; }
  else if (savingsPct >= 5) { zone = 'good'; zoneLabel = 'Hợp lý ✅'; }

  return { retailTotal, comboPrice, savings, savingsPct, zone, zoneLabel };
}

// ─── Generate insight ─────────────────────────────────────

export function generateComboInsight(
  comparison: RetailVsCombo,
  combo: ComboConfig,
): ComboInsight {
  const totalQty = combo.items.reduce((s, i) => s + i.quantity, 0);
  const diff = comparison.comboProfit - comparison.retailProfit;

  if (diff > 0) {
    return {
      icon: '💡',
      text: `Bán combo lời thêm ${formatVND(Math.round(diff))}/đơn so với bán lẻ từng cái. Khách hàng cũng tiết kiệm được ${formatVND(Math.round(comparison.retailTotal - comparison.comboPrice))} so với mua lẻ.`,
    };
  }

  return {
    icon: '💡',
    text: `Bán lẻ từng cái lời hơn ${formatVND(Math.round(Math.abs(diff)))}/đơn, nhưng bán combo giúp bạn bán được ${totalQty} SP trong 1 đơn — tiết kiệm thời gian chăm sóc khách, đóng gói và giảm tỷ lệ hoàn hàng.`,
  };
}

// ─── 3 price suggestions ──────────────────────────────────

export function getComboPriceSuggestions(
  combo: ComboConfig,
  globalConfig: CostConfig,
  minPrice: number,
): ComboPriceSuggestion[] {
  const totalCost = combo.items.reduce((s, i) => s + effectiveCostPrice(i.costPrice, globalConfig) * i.quantity, 0);
  const ch = globalConfig.channels[combo.channel];
  const pctRate = totalPercentRate(combo.channel, globalConfig);

  function marginAt(price: number): number {
    const costs = totalCost + price * pctRate + combo.packagingCost + globalConfig.returnRate * globalConfig.returnShippingCost;
    return price > 0 ? (price - costs) / price : 0;
  }

  const recommended = Math.ceil(minPrice * 1.1 / 1000) * 1000;
  const attractive = Math.ceil(minPrice * 0.93 / 1000) * 1000;

  return [
    { label: 'Tối thiểu', price: minPrice, margin: marginAt(minPrice), note: 'Không nên thấp hơn mức này' },
    { label: 'Hợp lý', price: recommended, margin: marginAt(recommended), note: 'Cân bằng margin & hấp dẫn', highlight: true },
    { label: 'Hấp dẫn', price: attractive, margin: marginAt(attractive), note: 'Tăng tỷ lệ chuyển đổi' },
  ];
}

// ─── Combo Templates ──────────────────────────────────────

export interface ComboTemplate {
  name: string;
  items: ComboItem[];
  packagingCost: number;
}

export const COMBO_TEMPLATES: ComboTemplate[] = [
  {
    name: 'Bộ 4 chân thẳng',
    items: [{ name: 'Chân gỗ thẳng', costPrice: 23000, quantity: 4 }],
    packagingCost: 8000,
  },
  {
    name: 'Bộ 4 chân + vít & miếng đệm',
    items: [
      { name: 'Chân gỗ thẳng', costPrice: 23000, quantity: 4 },
      { name: 'Vít inox (bộ)', costPrice: 5000, quantity: 1 },
      { name: 'Miếng đệm bảo vệ', costPrice: 3000, quantity: 4 },
    ],
    packagingCost: 10000,
  },
  {
    name: 'Bộ 2 chân (bàn nhỏ)',
    items: [{ name: 'Chân gỗ thẳng', costPrice: 23000, quantity: 2 }],
    packagingCost: 6000,
  },
];
