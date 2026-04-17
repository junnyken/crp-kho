import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Plus, Trash2, Search, Package, Copy, Save, Sparkles, ChevronRight } from 'lucide-react';
import {
  CostConfig, ChannelKey, CHANNEL_LABELS,
  formatVND, formatPercent,
} from '../../utils/profitCalculator';
import {
  ComboItem, ComboConfig, COMBO_TEMPLATES,
  calculateComboPrice, calculateRetailComparison,
  calculateDiscountAnalysis, generateComboInsight,
  getComboPriceSuggestions,
} from '../../utils/comboCalculator';
import { getProducts } from '../../services/product.service.js';
import { createProduct } from '../../services/product.service.js';

interface Props {
  config: CostConfig;
}

// ─── Product search dropdown ──────────────────────────────

function ProductSearch({ onSelect }: { onSelect: (name: string, cost: number) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<any>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const doSearch = useCallback((q: string) => {
    if (q.length < 2) { setResults([]); return; }
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const res = await getProducts({ search: q, limit: 8, is_active: true });
      if (res.success) setResults(res.data || []);
    }, 300);
  }, []);

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          value={query}
          onChange={e => { setQuery(e.target.value); doSearch(e.target.value); setOpen(true); }}
          onFocus={() => query.length >= 2 && setOpen(true)}
          placeholder="🔍 Tìm sản phẩm từ danh sách..."
          className="w-full pl-9 pr-3 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50"
        />
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-20 top-full mt-1 w-full bg-bg-card border border-border-muted rounded-xl shadow-xl max-h-48 overflow-y-auto">
          {results.map((p: any) => (
            <button key={p.id} onClick={() => { onSelect(p.name, p.cost_price); setQuery(''); setResults([]); setOpen(false); }}
              className="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-bg-app transition-colors cursor-pointer text-left">
              <div>
                <p className="font-semibold text-text-main">{p.name}</p>
                <p className="text-text-muted font-mono">{p.sku}</p>
              </div>
              <span className="text-text-muted shrink-0">{formatVND(p.cost_price)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Breakdown Row ────────────────────────────────────────

function BRow({ label, amount, total, highlight, danger }: { label: string; amount: number; total: number; highlight?: boolean; danger?: boolean }) {
  const pct = total > 0 ? (amount / total) * 100 : 0;
  return (
    <div className="flex items-center justify-between text-xs">
      <span className={highlight ? 'font-bold text-green-400' : danger ? 'font-bold text-red-400' : 'text-text-muted'}>{label}</span>
      <div className="flex items-center gap-3">
        <span className={`font-mono ${highlight ? 'font-bold text-green-400' : danger ? 'font-bold text-red-400' : 'text-text-main'}`}>{formatVND(Math.round(amount))}</span>
        <span className="text-text-muted/40 w-12 text-right text-[10px]">({pct.toFixed(1)}%)</span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════

export default function ComboTab({ config }: Props) {
  const channelKeys: ChannelKey[] = ['facebook', 'zalo', 'shopee', 'website'];

  const [comboName, setComboName] = useState('');
  const [items, setItems] = useState<ComboItem[]>([{ name: '', costPrice: 0, quantity: 1 }]);
  const [channel, setChannel] = useState<ChannelKey>('facebook');
  const [targetMargin, setTargetMargin] = useState(0.30);
  const [packagingOverride, setPackagingOverride] = useState(config.packagingCost);
  const [useCustomPkg, setUseCustomPkg] = useState(false);
  const [copyMsg, setCopyMsg] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  const addItem = () => setItems(prev => [...prev, { name: '', costPrice: 0, quantity: 1 }]);
  const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx));
  const updateItem = (idx: number, partial: Partial<ComboItem>) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, ...partial } : item));
  };

  const activePkg = useCustomPkg ? packagingOverride : config.packagingCost;
  const validItems = items.filter(i => i.costPrice > 0 && i.quantity > 0);
  const totalCostRaw = items.reduce((s, i) => s + i.costPrice * i.quantity, 0);

  const comboConfig: ComboConfig = useMemo(() => ({
    name: comboName,
    items: validItems,
    channel,
    targetMargin,
    packagingCost: activePkg,
  }), [comboName, validItems, channel, targetMargin, activePkg]);

  const result = useMemo(() => validItems.length > 0 ? calculateComboPrice(comboConfig, config) : null, [comboConfig, config]);
  const comparison = useMemo(() => result && !result.error ? calculateRetailComparison(comboConfig, config, result.minPrice) : null, [result, comboConfig, config]);
  const suggestions = useMemo(() => result && !result.error ? getComboPriceSuggestions(comboConfig, config, result.minPrice) : [], [result, comboConfig, config]);
  const insight = useMemo(() => comparison ? generateComboInsight(comparison, comboConfig) : null, [comparison, comboConfig]);
  const discount = useMemo(() => comparison && suggestions.length > 1 ? calculateDiscountAnalysis(comparison.retailTotal, suggestions[1].price) : null, [comparison, suggestions]);

  const applyTemplate = (tpl: typeof COMBO_TEMPLATES[0]) => {
    setItems(tpl.items.map(i => ({ ...i })));
    setComboName(tpl.name);
    setPackagingOverride(tpl.packagingCost);
    setUseCustomPkg(true);
  };

  const handleCopy = () => {
    if (!result || !suggestions.length) return;
    const recPrice = suggestions[1]?.price || result.minPrice;
    const text = `${comboName || 'Combo'} | Giá: ${formatVND(recPrice)}\n${discount ? `Tiết kiệm ${formatVND(Math.round(discount.savings))} so với mua lẻ (${discount.savingsPct.toFixed(0)}%)` : ''}`;
    navigator.clipboard.writeText(text);
    setCopyMsg('Đã copy!');
    setTimeout(() => setCopyMsg(''), 2000);
  };

  const handleSaveAsProduct = async () => {
    if (!result || !suggestions.length) return;
    const recPrice = suggestions[1]?.price || result.minPrice;
    const payload = {
      name: comboName || `Combo ${items.map(i => i.name).filter(Boolean).join(' + ')}`,
      sku: `COMBO-${Date.now().toString(36).toUpperCase()}`,
      sale_price: recPrice,
      cost_price: totalCostRaw,
      unit: 'bộ',
      current_stock: 0,
      min_stock: 0,
      description: `Combo: ${items.map(i => `${i.quantity}× ${i.name}`).join(' + ')}`,
    };
    setSaveMsg('Đang lưu...');
    try {
      const res = await createProduct(payload, []);
      setSaveMsg(res.success ? '✅ Đã lưu!' : '❌ Lỗi');
    } catch { setSaveMsg('❌ Lỗi'); }
    setTimeout(() => setSaveMsg(''), 3000);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h3 className="text-sm font-bold text-text-main">Tính giá bán tối ưu cho combo/bộ sản phẩm</h3>
        <p className="text-[10px] text-text-muted mt-0.5">Tăng giá trị đơn hàng, giảm chi phí/sản phẩm</p>
      </div>

      {/* ═══ SECTION D: TEMPLATES ═══ */}
      <div>
        <p className="text-xs font-semibold text-text-muted mb-2">⚡ Mẫu combo phổ biến — Click để dùng ngay</p>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {COMBO_TEMPLATES.map((tpl, i) => (
            <button key={i} onClick={() => applyTemplate(tpl)}
              className="shrink-0 w-44 p-3 bg-bg-app border border-border-muted rounded-xl text-left hover:border-primary/30 transition-all cursor-pointer group">
              <p className="text-xs font-bold text-text-main group-hover:text-primary transition-colors">{tpl.name}</p>
              <p className="text-[10px] text-text-muted mt-1">SL: {tpl.items.map(i => i.quantity).join('+')}</p>
              <p className="text-[10px] text-primary font-semibold mt-2 flex items-center gap-1">Dùng mẫu này <ChevronRight size={10} /></p>
            </button>
          ))}
        </div>
      </div>

      {/* ═══ SECTION A: CONFIG ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          {/* Combo name */}
          <div>
            <label className="block text-[10px] text-text-muted mb-1 font-semibold">📦 Tên combo (tuỳ chọn)</label>
            <input value={comboName} onChange={e => setComboName(e.target.value)} placeholder="VD: Bộ 4 chân gỗ 300mm" className="w-full px-3 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
          </div>

          {/* Product search */}
          <div>
            <label className="block text-[10px] text-text-muted mb-1 font-semibold">Thêm sản phẩm từ kho</label>
            <ProductSearch onSelect={(name, cost) => setItems(prev => [...prev, { name, costPrice: cost, quantity: 1 }])} />
          </div>

          {/* Items table */}
          <div>
            <label className="block text-[10px] text-text-muted mb-1.5 font-semibold">Sản phẩm trong combo</label>
            <div className="border border-border-muted rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead><tr className="bg-bg-app/70"><th className="text-left px-3 py-2 font-semibold text-text-muted">Tên</th><th className="text-center px-2 py-2 font-semibold text-text-muted w-24">Giá vốn</th><th className="text-center px-2 py-2 font-semibold text-text-muted w-14">SL</th><th className="text-right px-2 py-2 font-semibold text-text-muted w-24">T.Vốn</th><th className="w-8"></th></tr></thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={idx} className="border-t border-border-muted/30">
                      <td className="px-2 py-1.5"><input value={item.name} onChange={e => updateItem(idx, { name: e.target.value })} placeholder="Tên SP" className="w-full px-2 py-1 bg-bg-app border border-border-muted rounded-lg text-xs text-text-main focus:outline-none focus:border-primary/50" /></td>
                      <td className="px-1 py-1.5"><input type="number" value={item.costPrice || ''} onChange={e => updateItem(idx, { costPrice: Number(e.target.value) })} min={0} className="w-full px-2 py-1 bg-bg-app border border-border-muted rounded-lg text-xs text-text-main text-center focus:outline-none focus:border-primary/50" /></td>
                      <td className="px-1 py-1.5"><input type="number" value={item.quantity} onChange={e => updateItem(idx, { quantity: Math.max(1, Number(e.target.value)) })} min={1} className="w-full px-2 py-1 bg-bg-app border border-border-muted rounded-lg text-xs text-text-main text-center focus:outline-none focus:border-primary/50" /></td>
                      <td className="px-2 py-1.5 text-right font-mono text-text-muted">{formatVND(item.costPrice * item.quantity)}</td>
                      <td className="px-1 py-1.5">{items.length > 1 && <button onClick={() => removeItem(idx)} className="p-1 text-text-muted hover:text-danger transition-colors cursor-pointer"><Trash2 size={12} /></button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-2">
              <button onClick={addItem} className="flex items-center gap-1 text-xs text-primary font-semibold hover:bg-primary/10 px-2 py-1 rounded-lg transition-colors cursor-pointer"><Plus size={12} /> Thêm sản phẩm</button>
              <p className="text-xs font-bold text-primary">Tổng giá vốn: {formatVND(totalCostRaw)}</p>
            </div>
          </div>

          {/* Channel & margin */}
          <div>
            <label className="block text-[10px] text-text-muted mb-1.5 font-semibold">Kênh bán</label>
            <div className="flex flex-wrap gap-2">
              {channelKeys.map(ch => { const info = CHANNEL_LABELS[ch]; return (
                <button key={ch} onClick={() => setChannel(ch)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${channel === ch ? 'bg-primary text-black' : 'bg-bg-app border border-border-muted text-text-muted hover:text-text-main'}`}>{info.emoji} {info.label}</button>
              ); })}
            </div>
          </div>
          <div>
            <label className="block text-[10px] text-text-muted mb-1 font-semibold">Lợi nhuận mục tiêu: {(targetMargin * 100).toFixed(0)}%</label>
            <input type="range" min={0.10} max={0.60} step={0.01} value={targetMargin} onChange={e => setTargetMargin(Number(e.target.value))} className="w-full accent-primary" />
          </div>

          {/* Packaging override */}
          <div className="p-3 bg-bg-app border border-border-muted rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[10px] text-text-muted font-semibold">📦 Chi phí đóng gói combo</label>
              <button onClick={() => setUseCustomPkg(!useCustomPkg)} className="text-[9px] text-primary font-semibold cursor-pointer hover:underline">
                {useCustomPkg ? '↩ Dùng mặc định' : '✏ Tuỳ chỉnh'}
              </button>
            </div>
            {useCustomPkg ? (
              <div className="relative max-w-[160px]">
                <input type="number" value={packagingOverride || ''} onChange={e => setPackagingOverride(Number(e.target.value))} min={0} className="w-full px-3 py-2 bg-bg-card border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50 pr-8" />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-text-muted">₫</span>
              </div>
            ) : (
              <p className="text-xs text-text-main font-semibold">{formatVND(config.packagingCost)}</p>
            )}
            <p className="text-[9px] text-text-muted/60">Combo thường chỉ cần đóng gói 1 lần → tiết kiệm so với bán lẻ từng cái</p>
          </div>
        </div>

        {/* ═══ SECTION B: RESULTS ═══ */}
        <div className="space-y-4">
          {result && !result.error && (
            <>
              {/* Main price card */}
              <div className="p-5 bg-bg-app border-2 border-primary/30 rounded-2xl">
                <p className="text-xs text-text-muted mb-1 flex items-center gap-1.5"><Package size={12} className="text-primary" /> GIÁ BÁN COMBO TỐI THIỂU</p>
                <p className="text-3xl font-black text-primary my-2">{formatVND(result.minPrice)}</p>
                {comboName && <p className="text-[10px] text-text-muted">{comboName}</p>}
                <p className="text-[10px] text-text-muted">Để đạt lợi nhuận {(targetMargin * 100).toFixed(0)}%</p>
                <div className="mt-4 pt-4 border-t border-border-muted/30 space-y-1.5">
                  <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-2">Chi tiết phân bổ combo</p>
                  <BRow label="Tổng giá vốn" amount={result.breakdown.totalCost} total={result.minPrice} />
                  <BRow label={`Quảng cáo (${(config.channels[channel].adRate * 100).toFixed(0)}%)`} amount={result.breakdown.adsCost} total={result.minPrice} />
                  {result.breakdown.platformFee > 0 && <BRow label={`Phí sàn (${(config.channels[channel].platformFee * 100).toFixed(0)}%)`} amount={result.breakdown.platformFee} total={result.minPrice} />}
                  <BRow label="Đóng gói" amount={result.breakdown.packagingCost} total={result.minPrice} />
                  <BRow label={`Hoàn hàng (${(config.returnRate * 100).toFixed(0)}%)`} amount={result.breakdown.returnCost} total={result.minPrice} />
                  {result.breakdown.paymentFee > 0 && <BRow label="Phí TT online" amount={result.breakdown.paymentFee} total={result.minPrice} />}
                  {result.breakdown.voucherCost > 0 && <BRow label="Voucher" amount={result.breakdown.voucherCost} total={result.minPrice} />}
                  {result.breakdown.taxCost > 0 && <BRow label="Thuế" amount={result.breakdown.taxCost} total={result.minPrice} />}
                  <div className="border-t border-border-muted/30 pt-1.5 mt-1.5">
                    <BRow label={`Lợi nhuận (${formatPercent(result.actualMargin)})`} amount={result.breakdown.profit} total={result.minPrice} highlight={result.breakdown.profit >= 0} danger={result.breakdown.profit < 0} />
                  </div>
                </div>
              </div>

              {/* 3 price suggestions */}
              <div className="grid grid-cols-3 gap-2">
                {suggestions.map(s => (
                  <div key={s.label} className={`p-3 rounded-xl text-center ${s.highlight ? 'bg-primary/15 border-2 border-primary/40' : 'bg-bg-app border border-border-muted'}`}>
                    <p className="text-[9px] text-text-muted">{s.label}</p>
                    <p className="text-sm font-bold text-text-main mt-0.5">{formatVND(s.price)}</p>
                    <p className="text-[9px] text-text-muted">Lãi {(s.margin * 100).toFixed(0)}%</p>
                    <p className="text-[8px] text-text-muted/50 mt-1">{s.note}</p>
                  </div>
                ))}
              </div>

              {/* Retail vs Combo comparison */}
              {comparison && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-bg-app border border-border-muted rounded-xl space-y-2">
                    <p className="text-xs font-bold text-text-main">📦 Bán lẻ từng cái</p>
                    <p className="text-lg font-bold text-text-main">{formatVND(Math.round(comparison.retailTotal))}</p>
                    <div className="space-y-1 text-[10px] text-text-muted">
                      <p>Ads: {formatVND(Math.round(comparison.retailAds))}</p>
                      <p>Đóng gói: {formatVND(Math.round(comparison.retailPackaging))}</p>
                      <p>Hoàn hàng: {formatVND(Math.round(comparison.retailReturn))}</p>
                    </div>
                    <div className="pt-2 border-t border-border-muted/30">
                      <p className="text-xs font-bold text-green-400">Lời: {formatVND(Math.round(comparison.retailProfit))}</p>
                      <p className="text-[10px] text-text-muted">Margin: {formatPercent(comparison.retailMargin)}</p>
                    </div>
                  </div>
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-2">
                    <p className="text-xs font-bold text-primary">🎁 Bán combo</p>
                    <p className="text-lg font-bold text-primary">{formatVND(result.minPrice)}</p>
                    <div className="space-y-1 text-[10px] text-text-muted">
                      <p>Ads: {formatVND(Math.round(comparison.comboAds))}</p>
                      <p>Đóng gói: {formatVND(Math.round(comparison.comboPackaging))}</p>
                      <p>Hoàn hàng: {formatVND(Math.round(comparison.comboReturn))}</p>
                    </div>
                    <div className="pt-2 border-t border-primary/20">
                      <p className="text-xs font-bold text-green-400">Lời: {formatVND(Math.round(comparison.comboProfit))}</p>
                      <p className="text-[10px] text-text-muted">Margin: {formatPercent(comparison.comboMargin)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Insight banner */}
              {insight && (
                <div className="p-3 bg-primary/5 border-l-4 border-primary rounded-r-xl">
                  <p className="text-xs text-text-main leading-relaxed">{insight.icon} {insight.text}</p>
                </div>
              )}

              {/* ═══ SECTION C: DISCOUNT ANALYSIS ═══ */}
              {discount && (
                <div className="p-4 bg-bg-app border border-border-muted rounded-xl space-y-3">
                  <p className="text-xs font-semibold text-text-main">🏷️ Mức chiết khấu so với mua lẻ</p>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${discount.zone === 'good' ? 'bg-green-500/20 text-green-400' : discount.zone === 'attractive' ? 'bg-amber-500/20 text-amber-400' : discount.zone === 'danger' ? 'bg-red-500/20 text-red-400' : 'bg-border-muted text-text-muted'}`}>
                      Tiết kiệm {formatVND(Math.round(discount.savings))} ({discount.savingsPct.toFixed(0)}%)
                    </span>
                    <span className="text-[10px] text-text-muted">{discount.zoneLabel}</span>
                  </div>
                  {/* Progress bar */}
                  <div>
                    <div className="relative h-3 bg-gradient-to-r from-red-500 via-green-500 via-amber-500 to-red-500 rounded-full overflow-hidden">
                      <div className="absolute top-0 w-1 h-full bg-white rounded-full shadow-lg transition-all duration-300" style={{ left: `${Math.min(discount.savingsPct / 30 * 100, 100)}%` }} />
                    </div>
                    <div className="flex justify-between text-[8px] text-text-muted/50 mt-1"><span>0%</span><span>5%</span><span>15%</span><span>25%</span><span>30%</span></div>
                    <div className="flex text-[7px] mt-0.5 gap-0">
                      <span className="w-[17%] text-center text-red-400">Ít hấp dẫn</span>
                      <span className="w-[33%] text-center text-green-400">Hợp lý ✅</span>
                      <span className="w-[33%] text-center text-amber-400">Hấp dẫn</span>
                      <span className="w-[17%] text-center text-red-400">Cẩn thận</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ═══ SECTION E: EXPORT ═══ */}
              <div className="flex gap-2">
                <button onClick={handleCopy} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-bg-app border border-border-muted rounded-xl text-xs font-semibold text-text-muted hover:text-primary hover:border-primary/30 transition-colors cursor-pointer">
                  <Copy size={13} /> {copyMsg || '📋 Copy thông tin combo'}
                </button>
                <button onClick={handleSaveAsProduct} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-primary/10 border border-primary/30 rounded-xl text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer">
                  <Save size={13} /> {saveMsg || '💾 Lưu thành sản phẩm'}
                </button>
              </div>
            </>
          )}

          {result?.error && (
            <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-2xl text-center">
              <p className="text-sm text-red-400 font-semibold">{result.error}</p>
            </div>
          )}

          {!result && (
            <div className="p-10 bg-bg-app border border-border-muted rounded-2xl text-center">
              <Package size={36} className="text-text-muted/20 mx-auto mb-3" />
              <p className="text-sm text-text-muted">Thêm sản phẩm vào combo và nhập giá vốn để xem kết quả</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
