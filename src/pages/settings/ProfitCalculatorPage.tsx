import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Save, Plus, Trash2, Calculator,
  CheckCircle2, AlertTriangle, XCircle, Info, Coins, BarChart3,
  CreditCard, Package, Tag, Receipt, Sparkles, Lightbulb,
} from 'lucide-react';
import {
  CostConfig, ChannelKey, CHANNEL_LABELS, DEFAULT_CONFIG, CostBreakdown,
  fixedCostBreakdown, calculateMinPrice, calculatePriceAtMargin,
  calculateProfit, compareChannels, generateInsights,
  formatVND, formatPercent, effectiveVoucherRate,
} from '../../utils/profitCalculator';
import AIInsightPanel from '../../components/calculator/AIInsightPanel';
import ComboTab from '../../components/calculator/ComboTab';
import type { PricingAnalysisInput } from '../../services/ai.service';

type CalcTab = 'price' | 'profit' | 'combo';

function numInput(value: number, onChange: (v: number) => void, opts?: { min?: number; max?: number; step?: number; className?: string; suffix?: string }) {
  return (
    <div className="relative">
      <input type="number" value={value || ''} onChange={e => onChange(Number(e.target.value))}
        min={opts?.min} max={opts?.max} step={opts?.step || 1}
        className={`w-full px-3 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50 ${opts?.className || ''}`} />
      {opts?.suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-text-muted pointer-events-none">{opts.suffix}</span>}
    </div>
  );
}

function Toggle({ enabled, onChange, label }: { enabled: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button onClick={() => onChange(!enabled)} className="flex items-center gap-2 cursor-pointer group">
      <div className={`w-8 h-4.5 rounded-full relative transition-colors ${enabled ? 'bg-primary' : 'bg-border-muted'}`}>
        <div className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-all ${enabled ? 'left-[18px]' : 'left-0.5'}`} />
      </div>
      <span className="text-xs font-semibold text-text-muted group-hover:text-text-main transition-colors">{label}</span>
    </button>
  );
}

// ─── Breakdown Row ────────────────────────────────────────

function Row({ label, amount, total, highlight, danger }: { label: string; amount: number; total: number; highlight?: boolean; danger?: boolean }) {
  const pct = total > 0 ? (amount / total) * 100 : 0;
  return (
    <div className="flex items-center justify-between text-xs">
      <span className={`${highlight ? 'font-bold text-green-400' : danger ? 'font-bold text-red-400' : 'text-text-muted'}`}>{label}</span>
      <div className="flex items-center gap-3">
        <span className={`font-mono ${highlight ? 'font-bold text-green-400' : danger ? 'font-bold text-red-400' : 'text-text-main'}`}>{formatVND(Math.round(amount))}</span>
        <span className="text-text-muted/40 w-12 text-right text-[10px]">({pct.toFixed(1)}%)</span>
      </div>
    </div>
  );
}

// ─── Breakdown component (reusable) ──────────────────────

function BreakdownView({ b, total, config, channel }: { b: CostBreakdown; total: number; config: CostConfig; channel: ChannelKey }) {
  const ch = config.channels[channel];
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-2">Chi tiết phân bổ</p>
      <Row label="Giá vốn" amount={b.costPrice} total={total} />
      {b.wastageCost > 0 && <Row label={`+ Hao hụt ${(config.wastageRate * 100).toFixed(0)}%`} amount={b.wastageCost} total={total} />}
      <Row label={`Quảng cáo (${(ch.adRate * 100).toFixed(0)}%)`} amount={b.adsCost} total={total} />
      {b.platformFee > 0 && <Row label={`Phí sàn (${(ch.platformFee * 100).toFixed(0)}%)`} amount={b.platformFee} total={total} />}
      <Row label="Đóng gói" amount={b.packagingCost} total={total} />
      <Row label={`Hoàn hàng (${(config.returnRate * 100).toFixed(0)}%)`} amount={b.returnCost} total={total} />
      {b.paymentFee > 0 && <Row label={`Phí TT online (${(config.paymentFeeRate * 100).toFixed(1)}%)`} amount={b.paymentFee} total={total} />}
      {b.voucherCost > 0 && <Row label={`Voucher (${(effectiveVoucherRate(config) * 100).toFixed(1)}%)`} amount={b.voucherCost} total={total} />}
      {b.taxCost > 0 && <Row label={`Thuế (${(config.taxRate * 100).toFixed(1)}%)`} amount={b.taxCost} total={total} />}
      {b.otherCost > 0 && <Row label="Chi phí khác" amount={b.otherCost} total={total} />}
      <div className="border-t border-border-muted/30 pt-1.5 mt-1.5">
        <Row label={`Lợi nhuận (${total > 0 ? formatPercent(b.profit / total) : '0%'})`} amount={b.profit} total={total} highlight={b.profit >= 0} danger={b.profit < 0} />
      </div>
    </div>
  );
}

export default function ProfitCalculatorPage() {
  const navigate = useNavigate();
  const [config, setConfig] = useState<CostConfig>({ ...DEFAULT_CONFIG });
  const [saving, setSaving] = useState(false);

  function updateConfig(partial: Partial<CostConfig>) { setConfig(prev => ({ ...prev, ...partial })); }
  function updateChannel(ch: ChannelKey, partial: Partial<{ adRate: number; platformFee: number }>) {
    setConfig(prev => ({ ...prev, channels: { ...prev.channels, [ch]: { ...prev.channels[ch], ...partial } } }));
  }
  function addOtherCost() { setConfig(prev => ({ ...prev, otherCosts: [...prev.otherCosts, { name: '', amount: 0 }] })); }
  function removeOtherCost(idx: number) { setConfig(prev => ({ ...prev, otherCosts: prev.otherCosts.filter((_, i) => i !== idx) })); }
  function updateOtherCost(idx: number, partial: Partial<{ name: string; amount: number }>) {
    setConfig(prev => ({ ...prev, otherCosts: prev.otherCosts.map((c, i) => i === idx ? { ...c, ...partial } : c) }));
  }

  const [calcTab, setCalcTab] = useState<CalcTab>('price');
  const [costPriceA, setCostPriceA] = useState(150000);
  const [channelA, setChannelA] = useState<ChannelKey>('facebook');
  const [targetMargin, setTargetMargin] = useState(0.30);
  const [productNameA, setProductNameA] = useState('');
  const [costPriceB, setCostPriceB] = useState(150000);
  const [salePriceB, setSalePriceB] = useState(299000);
  const [channelB, setChannelB] = useState<ChannelKey>('facebook');
  const [compareCost, setCompareCost] = useState(150000);
  const [compareSale, setCompareSale] = useState(299000);

  const fixedBD = useMemo(() => fixedCostBreakdown(config), [config]);
  const resultA = useMemo(() => costPriceA > 0 ? calculateMinPrice(costPriceA, channelA, targetMargin, config) : null, [costPriceA, channelA, targetMargin, config]);
  const suggestionsA = useMemo(() => {
    if (!costPriceA) return [];
    return [
      { label: 'Tối thiểu', margin: 0.30, price: calculatePriceAtMargin(costPriceA, channelA, 0.30, config) },
      { label: 'Hợp lý', margin: 0.40, price: calculatePriceAtMargin(costPriceA, channelA, 0.40, config) },
      { label: 'Lý tưởng', margin: 0.50, price: calculatePriceAtMargin(costPriceA, channelA, 0.50, config) },
    ];
  }, [costPriceA, channelA, config]);
  const resultB = useMemo(() => costPriceB > 0 && salePriceB > 0 ? calculateProfit(costPriceB, salePriceB, channelB, config) : null, [costPriceB, salePriceB, channelB, config]);
  const insightsB = useMemo(() => resultB ? generateInsights(costPriceB, salePriceB, channelB, config, resultB) : [], [resultB, costPriceB, salePriceB, channelB, config]);

  // AI panel data
  const calcDataA = useMemo((): PricingAnalysisInput | null => {
    if (!resultA || resultA.error) return null;
    return { productName: productNameA, costPrice: costPriceA, salePrice: resultA.minPrice, channel: CHANNEL_LABELS[channelA].label, adsRate: config.channels[channelA].adRate * 100, margin: resultA.actualMargin, returnRate: config.returnRate, packagingCost: config.packagingCost };
  }, [resultA, productNameA, costPriceA, channelA, config]);
  const calcDataB = useMemo((): PricingAnalysisInput | null => {
    if (!resultB) return null;
    return { productName: '', costPrice: costPriceB, salePrice: salePriceB, channel: CHANNEL_LABELS[channelB].label, adsRate: config.channels[channelB].adRate * 100, margin: resultB.margin, returnRate: config.returnRate, packagingCost: config.packagingCost };
  }, [resultB, costPriceB, salePriceB, channelB, config]);
  const comparison = useMemo(() => compareCost > 0 && compareSale > 0 ? compareChannels(compareCost, compareSale, config) : null, [compareCost, compareSale, config]);

  function handleSave() { setSaving(true); setTimeout(() => setSaving(false), 800); }
  const channelKeys: ChannelKey[] = ['facebook', 'zalo', 'shopee', 'website'];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/settings')} className="p-2 hover:bg-bg-card rounded-xl transition-colors cursor-pointer"><ArrowLeft size={16} className="text-text-muted" /></button>
        <div>
          <h1 className="text-lg font-bold text-text-main">Công cụ tính giá bán & lợi nhuận</h1>
          <p className="text-xs text-text-muted">Tính đúng giá bán để đảm bảo có lãi sau tất cả chi phí</p>
        </div>
      </div>

      {/* ═══ SECTION 1: CẤU HÌNH CHI PHÍ ═══ */}
      <div className="card space-y-5">
        <div>
          <h2 className="text-sm font-bold text-text-main flex items-center gap-2">⚙️ Chi phí vận hành hàng tháng</h2>
          <p className="text-[10px] text-text-muted mt-0.5">Cấu hình 1 lần — tự động áp dụng vào mọi tính toán</p>
        </div>

        {/* Staff ref card */}
        <div className="p-4 bg-bg-app border border-border-muted rounded-xl space-y-3">
          <h3 className="text-xs font-semibold text-text-main flex items-center gap-2">💼 Chi phí nhân viên</h3>
          <div className="max-w-xs">
            <label className="block text-[10px] text-text-muted mb-1 font-semibold">Tổng lương/tháng</label>
            {numInput(config.staffCostPerMonth, v => updateConfig({ staffCostPerMonth: v }), { suffix: '₫', min: 0 })}
          </div>
          <div className="flex items-start gap-2 p-2.5 bg-amber-500/10 border border-amber-500/15 rounded-lg">
            <AlertTriangle size={12} className="text-amber-400 mt-0.5 shrink-0" />
            <div className="text-[10px] text-amber-400 leading-relaxed">Chi phí này <span className="font-bold">KHÔNG</span> tính vào giá từng đơn hàng. Dùng để theo dõi tổng chi phí vận hành tháng.</div>
          </div>
        </div>

        {/* Packaging */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">📦 Đóng gói</h3>
          <div>
            <label className="block text-[10px] text-text-muted mb-1 font-semibold">Chi phí đóng gói/đơn: {formatVND(config.packagingCost)}</label>
            <input type="range" min={0} max={20000} step={1000} value={config.packagingCost} onChange={e => updateConfig({ packagingCost: Number(e.target.value) })} className="w-full accent-primary" />
            <div className="flex justify-between text-[9px] text-text-muted/50"><span>0₫</span><span>20,000₫</span></div>
          </div>
        </div>

        {/* Return */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">🔄 Tỷ lệ hoàn hàng</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-text-muted mb-1 font-semibold">Tỷ lệ hoàn: {(config.returnRate * 100).toFixed(0)}%</label>
              <input type="range" min={0} max={0.30} step={0.01} value={config.returnRate} onChange={e => updateConfig({ returnRate: Number(e.target.value) })} className="w-full accent-primary" />
              <div className="flex justify-between text-[9px] text-text-muted/50"><span>0%</span><span>30%</span></div>
            </div>
            <div>
              <label className="block text-[10px] text-text-muted mb-1 font-semibold">Chi phí hoàn hàng/đơn</label>
              {numInput(config.returnShippingCost, v => updateConfig({ returnShippingCost: v }), { suffix: '₫', min: 0 })}
            </div>
          </div>
        </div>

        {/* Channel costs */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">📢 Phí theo kênh bán</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {channelKeys.map(ch => {
              const info = CHANNEL_LABELS[ch]; const chData = config.channels[ch]; const total = chData.adRate + chData.platformFee;
              return (
                <div key={ch} className="p-3 bg-bg-app border border-border-muted rounded-xl space-y-2.5">
                  <p className="text-xs font-bold text-text-main flex items-center gap-1.5">{info.emoji} {info.label}</p>
                  <div><label className="block text-[9px] text-text-muted mb-0.5">Ads</label><div className="flex items-center gap-1"><input type="number" min={0} max={50} step={1} value={Math.round(chData.adRate * 100)} onChange={e => updateChannel(ch, { adRate: Number(e.target.value) / 100 })} className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-xs text-text-main focus:outline-none focus:border-primary/50" /><span className="text-xs text-text-muted">%</span></div></div>
                  <div><label className="block text-[9px] text-text-muted mb-0.5">Phí sàn</label><div className="flex items-center gap-1"><input type="number" min={0} max={30} step={1} value={Math.round(chData.platformFee * 100)} onChange={e => updateChannel(ch, { platformFee: Number(e.target.value) / 100 })} className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-xs text-text-main focus:outline-none focus:border-primary/50" /><span className="text-xs text-text-muted">%</span></div></div>
                  <div className="pt-1.5 border-t border-border-muted/40"><p className="text-[10px] text-text-muted">Tổng: <span className="font-bold text-primary">{(total * 100).toFixed(0)}%</span></p></div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── NEW TOGGLE SECTIONS ─── */}
        <div className="space-y-4">
          {/* Payment fee */}
          <div className="p-4 bg-bg-app border border-border-muted rounded-xl space-y-3">
            <Toggle enabled={config.paymentFeeEnabled} onChange={v => updateConfig({ paymentFeeEnabled: v })} label="💳 Phí thanh toán online" />
            {config.paymentFeeEnabled && (
              <div className="pl-10 space-y-2 animate-fade-in">
                <div className="max-w-xs"><label className="block text-[9px] text-text-muted mb-0.5 font-semibold">Phí (%)</label><div className="flex items-center gap-1"><input type="number" min={0} max={10} step={0.1} value={(config.paymentFeeRate * 100).toFixed(1)} onChange={e => updateConfig({ paymentFeeRate: Number(e.target.value) / 100 })} className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-xs text-text-main focus:outline-none focus:border-primary/50" /><span className="text-xs text-text-muted">%</span></div></div>
                <p className="text-[9px] text-text-muted/60">Trừ vào mỗi đơn thanh toán online (MoMo, VNPay, Thẻ...) </p>
              </div>
            )}
          </div>

          {/* Wastage */}
          <div className="p-4 bg-bg-app border border-border-muted rounded-xl space-y-3">
            <Toggle enabled={config.wastageEnabled} onChange={v => updateConfig({ wastageEnabled: v })} label="📦 Tỷ lệ hao hụt & hàng lỗi" />
            {config.wastageEnabled && (
              <div className="pl-10 space-y-2 animate-fade-in">
                <label className="block text-[9px] text-text-muted font-semibold">Tỷ lệ hao hụt: {(config.wastageRate * 100).toFixed(0)}%</label>
                <input type="range" min={0} max={0.10} step={0.01} value={config.wastageRate} onChange={e => updateConfig({ wastageRate: Number(e.target.value) })} className="w-full accent-primary" />
                <div className="flex justify-between text-[9px] text-text-muted/50"><span>0%</span><span>10%</span></div>
                <p className="text-[9px] text-text-muted/60">Hàng vỡ, hỏng, hao hụt khi cắt/đóng gói — tăng giá vốn thực tế</p>
              </div>
            )}
          </div>

          {/* Voucher */}
          <div className="p-4 bg-bg-app border border-border-muted rounded-xl space-y-3">
            <Toggle enabled={config.voucherEnabled} onChange={v => updateConfig({ voucherEnabled: v })} label="🎟️ Voucher & Flash Sale" />
            {config.voucherEnabled && (
              <div className="pl-10 space-y-2 animate-fade-in">
                <div className="grid grid-cols-2 gap-3 max-w-sm">
                  <div><label className="block text-[9px] text-text-muted mb-0.5 font-semibold">Chiết khấu TB/đơn</label><div className="flex items-center gap-1"><input type="number" min={0} max={50} step={1} value={Math.round(config.voucherDiscount * 100)} onChange={e => updateConfig({ voucherDiscount: Number(e.target.value) / 100 })} className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-xs text-text-main focus:outline-none focus:border-primary/50" /><span className="text-xs text-text-muted">%</span></div></div>
                  <div><label className="block text-[9px] text-text-muted mb-0.5 font-semibold">Tần suất áp dụng</label><div className="flex items-center gap-1"><input type="number" min={0} max={100} step={5} value={Math.round(config.voucherFrequency * 100)} onChange={e => updateConfig({ voucherFrequency: Number(e.target.value) / 100 })} className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-xs text-text-main focus:outline-none focus:border-primary/50" /><span className="text-xs text-text-muted">%</span></div></div>
                </div>
                <p className="text-[10px] text-primary font-semibold">Effective: {(config.voucherDiscount * 100).toFixed(0)}% × {(config.voucherFrequency * 100).toFixed(0)}% = {(effectiveVoucherRate(config) * 100).toFixed(1)}%/đơn</p>
              </div>
            )}
          </div>

          {/* Tax */}
          <div className="p-4 bg-bg-app border border-border-muted rounded-xl space-y-3">
            <Toggle enabled={config.taxEnabled} onChange={v => updateConfig({ taxEnabled: v })} label="🧾 Thuế kinh doanh" />
            {config.taxEnabled && (
              <div className="pl-10 space-y-2 animate-fade-in">
                <div className="flex flex-wrap gap-1.5">
                  {[{ l: 'Hộ KD', r: 0.005 }, { l: 'VAT 8%', r: 0.08 }, { l: 'VAT 10%', r: 0.10 }].map(t => (
                    <button key={t.l} onClick={() => updateConfig({ taxRate: t.r })} className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-all ${Math.abs(config.taxRate - t.r) < 0.001 ? 'bg-primary text-black' : 'bg-bg-card border border-border-muted text-text-muted'}`}>{t.l} ({(t.r * 100).toFixed(1)}%)</button>
                  ))}
                </div>
                <div className="max-w-[120px]"><label className="block text-[9px] text-text-muted mb-0.5 font-semibold">Tuỳ chỉnh</label><div className="flex items-center gap-1"><input type="number" min={0} max={30} step={0.1} value={(config.taxRate * 100).toFixed(1)} onChange={e => updateConfig({ taxRate: Number(e.target.value) / 100 })} className="w-full px-2 py-1.5 bg-bg-card border border-border-muted rounded-lg text-xs text-text-main focus:outline-none focus:border-primary/50" /><span className="text-xs text-text-muted">%</span></div></div>
              </div>
            )}
          </div>
        </div>

        {/* Other costs */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">📋 Chi phí khác</h3>
          {config.otherCosts.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input value={c.name} onChange={e => updateOtherCost(i, { name: e.target.value })} placeholder="VD: Thuê kho" className="flex-1 px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-xs text-text-main focus:outline-none focus:border-primary/50" />
              <div className="relative w-40"><input type="number" value={c.amount || ''} onChange={e => updateOtherCost(i, { amount: Number(e.target.value) })} placeholder="Số tiền" min={0} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-xs text-text-main focus:outline-none focus:border-primary/50 pr-12" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] text-text-muted">₫/tháng</span></div>
              <button onClick={() => removeOtherCost(i)} className="p-1.5 text-text-muted hover:text-danger transition-colors cursor-pointer"><Trash2 size={13} /></button>
            </div>
          ))}
          <button onClick={addOtherCost} className="flex items-center gap-1.5 px-3 py-2 text-xs text-primary font-semibold hover:bg-primary/10 rounded-xl transition-colors cursor-pointer"><Plus size={13} /> Thêm chi phí khác</button>
        </div>

        {/* Summary */}
        <div className="p-4 bg-bg-app border border-primary/20 rounded-xl">
          <p className="text-xs text-text-muted mb-2 font-semibold">Tổng chi phí cố định/đơn hàng:</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
            <span>Đóng gói: {formatVND(fixedBD.packagingCost)}</span><span className="text-text-muted/30">+</span>
            <span>Hoàn hàng: {formatVND(fixedBD.returnCost)}</span>
            {fixedBD.otherPerOrder > 0 && <><span className="text-text-muted/30">+</span><span>Khác: {formatVND(fixedBD.otherPerOrder)}</span></>}
          </div>
          <p className="text-lg font-bold text-primary mt-2">= {formatVND(fixedBD.total)}/đơn</p>
          <p className="text-[9px] text-text-muted/50 mt-1">+ Phí % tính trên giá bán (ads, phí sàn{config.paymentFeeEnabled ? ', TT online' : ''}{config.voucherEnabled ? ', voucher' : ''}{config.taxEnabled ? ', thuế' : ''})</p>
        </div>

        <button onClick={handleSave} className="btn-primary flex items-center gap-1.5 !text-xs"><Save size={13} /> {saving ? 'Đang lưu...' : '💾 Lưu cấu hình'}</button>
      </div>

      {/* ═══ SECTION 2: CALCULATOR ═══ */}
      <div className="card space-y-5">
        <div className="flex items-center gap-1 bg-bg-app rounded-xl p-1">
          <button onClick={() => setCalcTab('price')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${calcTab === 'price' ? 'bg-primary text-black' : 'text-text-muted hover:text-text-main'}`}><Calculator size={14} /> Tính giá bán</button>
          <button onClick={() => setCalcTab('profit')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${calcTab === 'profit' ? 'bg-primary text-black' : 'text-text-muted hover:text-text-main'}`}><BarChart3 size={14} /> Kiểm tra lãi/lỗ</button>
          <button onClick={() => setCalcTab('combo')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${calcTab === 'combo' ? 'bg-primary text-black' : 'text-text-muted hover:text-text-main'}`}><Package size={14} /> Tối ưu giá combo</button>
        </div>

        {/* Tab A */}
        {calcTab === 'price' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div><label className="block text-[10px] text-text-muted mb-1 font-semibold">Tên sản phẩm (tuỳ chọn)</label><input value={productNameA} onChange={e => setProductNameA(e.target.value)} placeholder="VD: Bản lề giảm chấn inox 304" className="w-full px-3 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" /></div>
              <div><label className="block text-[10px] text-text-muted mb-1 font-semibold">💰 Giá vốn sản phẩm *</label>{numInput(costPriceA, setCostPriceA, { suffix: '₫', min: 0, className: 'text-lg font-bold !border-primary/30 focus:!border-primary' })}</div>
              <div><label className="block text-[10px] text-text-muted mb-1.5 font-semibold">Kênh bán hàng</label><div className="flex flex-wrap gap-2">{channelKeys.map(ch => { const info = CHANNEL_LABELS[ch]; return (<button key={ch} onClick={() => setChannelA(ch)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${channelA === ch ? 'bg-primary text-black' : 'bg-bg-app border border-border-muted text-text-muted hover:text-text-main'}`}>{info.emoji} {info.label}</button>); })}</div></div>
              <div><label className="block text-[10px] text-text-muted mb-1 font-semibold">Lợi nhuận mục tiêu: {(targetMargin * 100).toFixed(0)}%</label><input type="range" min={0.10} max={0.80} step={0.01} value={targetMargin} onChange={e => setTargetMargin(Number(e.target.value))} className="w-full accent-primary" /><div className="flex justify-between text-[9px] text-text-muted/50"><span>10%</span><span>80%</span></div></div>
            </div>
            <div className="space-y-4">
              {resultA && !resultA.error && (
                <>
                  <div className="p-5 bg-bg-app border-2 border-primary/30 rounded-2xl">
                    <p className="text-xs text-text-muted mb-1 flex items-center gap-1.5"><Coins size={12} className="text-primary" /> GIÁ BÁN TỐI THIỂU</p>
                    <p className="text-3xl font-black text-primary my-2">{formatVND(resultA.minPrice)}</p>
                    <p className="text-[10px] text-text-muted">Để đạt lợi nhuận {(targetMargin * 100).toFixed(0)}%</p>
                    <div className="mt-4 pt-4 border-t border-border-muted/30">
                      <BreakdownView b={resultA.breakdown} total={resultA.minPrice} config={config} channel={channelA} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {suggestionsA.map(s => (
                      <button key={s.label} onClick={() => setTargetMargin(s.margin)} className={`p-3 rounded-xl text-center transition-all cursor-pointer ${targetMargin === s.margin ? 'bg-primary/15 border-2 border-primary/40' : 'bg-bg-app border border-border-muted hover:border-primary/30'}`}>
                        <p className="text-[9px] text-text-muted">{s.label}</p><p className="text-sm font-bold text-text-main mt-0.5">{formatVND(s.price)}</p><p className="text-[9px] text-text-muted">Lãi {(s.margin * 100).toFixed(0)}%</p>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {resultA?.error && (<div className="p-5 bg-red-500/10 border border-red-500/20 rounded-2xl text-center"><XCircle size={24} className="text-red-400 mx-auto mb-2" /><p className="text-sm text-red-400 font-semibold">{resultA.error}</p></div>)}
              {/* Gemini AI Panel */}
              {calcDataA && <AIInsightPanel calcData={calcDataA} />}
            </div>
          </div>
        )}

        {/* Tab B */}
        {calcTab === 'profit' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div><label className="block text-[10px] text-text-muted mb-1 font-semibold">💰 Giá vốn</label>{numInput(costPriceB, setCostPriceB, { suffix: '₫', min: 0 })}</div>
              <div><label className="block text-[10px] text-text-muted mb-1 font-semibold">🏷️ Giá bán</label>{numInput(salePriceB, setSalePriceB, { suffix: '₫', min: 0, className: 'text-lg font-bold !border-primary/30 focus:!border-primary' })}</div>
              <div><label className="block text-[10px] text-text-muted mb-1.5 font-semibold">Kênh bán</label><div className="flex flex-wrap gap-2">{channelKeys.map(ch => { const info = CHANNEL_LABELS[ch]; return (<button key={ch} onClick={() => setChannelB(ch)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${channelB === ch ? 'bg-primary text-black' : 'bg-bg-app border border-border-muted text-text-muted hover:text-text-main'}`}>{info.emoji} {info.label}</button>); })}</div></div>
            </div>
            <div className="space-y-4">
              {resultB && (
                <>
                  {/* Status */}
                  <div className={`p-5 rounded-2xl border-2 ${resultB.status === 'profit' ? 'bg-green-500/5 border-green-500/30' : resultB.status === 'low' ? 'bg-amber-500/5 border-amber-500/30' : 'bg-red-500/5 border-red-500/30'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {resultB.status === 'profit' && <CheckCircle2 size={20} className="text-green-400" />}
                      {resultB.status === 'low' && <AlertTriangle size={20} className="text-amber-400" />}
                      {resultB.status === 'loss' && <XCircle size={20} className="text-red-400" />}
                      <span className={`text-sm font-bold ${resultB.status === 'profit' ? 'text-green-400' : resultB.status === 'low' ? 'text-amber-400' : 'text-red-400'}`}>
                        {resultB.status === 'profit' ? '✅ CÓ LÃI' : resultB.status === 'low' ? '⚠️ LỜI ÍT' : '❌ BÁN LỖ'} — Margin: {formatPercent(resultB.margin)}
                      </span>
                    </div>
                    <p className={`text-2xl font-black ${resultB.status === 'profit' ? 'text-green-400' : resultB.status === 'low' ? 'text-amber-400' : 'text-red-400'}`}>{resultB.profit >= 0 ? '+' : ''}{formatVND(resultB.profit)}/đơn</p>
                    {resultB.status !== 'profit' && <p className="text-[10px] text-text-muted mt-2">{resultB.status === 'low' ? `Khuyến nghị: tăng giá lên ít nhất ${formatVND(resultB.recommendedPrice)}` : `Cần bán ít nhất: ${formatVND(resultB.recommendedPrice)}`}</p>}
                  </div>
                  {/* Gauge */}
                  <div className="p-4 bg-bg-app rounded-xl">
                    <div className="relative h-4 bg-gradient-to-r from-red-500 via-amber-500 via-green-500 to-emerald-500 rounded-full overflow-hidden"><div className="absolute top-0 w-1 h-full bg-white rounded-full shadow-lg transition-all duration-300" style={{ left: `${Math.min(Math.max(resultB.margin * 100, 0), 80) / 80 * 100}%` }} /></div>
                    <div className="flex justify-between text-[8px] text-text-muted/50 mt-1"><span>0%</span><span>10%</span><span>30%</span><span>50%</span><span>80%</span></div>
                    <div className="flex justify-between text-[8px] mt-0.5"><span>🔴</span><span>🟡</span><span>🟢</span><span>💚</span><span>⭐</span></div>
                  </div>
                  {/* Breakdown */}
                  <div className="p-4 bg-bg-app rounded-xl">
                    <BreakdownView b={resultB.breakdown} total={salePriceB} config={config} channel={channelB} />
                  </div>
                  {/* AI Insights */}
                  {insightsB.length > 0 && (
                    <div className="p-4 bg-[#1C2128] border border-primary/30 rounded-xl space-y-3">
                      <p className="text-xs font-bold text-text-main flex items-center gap-2"><Sparkles size={13} className="text-primary" /> 🤖 Phân tích AI</p>
                      {insightsB.map((ins, i) => (
                        <div key={i} className={`p-3 rounded-lg border text-xs leading-relaxed ${ins.type === 'success' ? 'bg-green-500/5 border-green-500/20 text-green-300' : ins.type === 'warning' ? 'bg-amber-500/5 border-amber-500/20 text-amber-300' : ins.type === 'danger' ? 'bg-red-500/5 border-red-500/20 text-red-300' : 'bg-blue-500/5 border-blue-500/20 text-blue-300'}`}>
                          <p className="font-bold mb-1">{ins.icon} {ins.title}</p>
                          <p className="text-text-muted">{ins.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Gemini AI Panel */}
                  {calcDataB && <AIInsightPanel calcData={calcDataB} onApplyPrice={(p) => setSalePriceB(p)} />}
                </>
              )}
            </div>
          </div>
        )}

        {/* Tab C: Combo */}
        {calcTab === 'combo' && (
          <ComboTab config={config} />
        )}
      </div>

      {/* ═══ SECTION 3: CHANNEL COMPARISON ═══ */}
      <div className="card space-y-4">
        <h2 className="text-sm font-bold text-text-main flex items-center gap-2"><BarChart3 size={14} className="text-primary" /> So sánh lợi nhuận theo kênh bán</h2>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <div><label className="block text-[10px] text-text-muted mb-1 font-semibold">Giá vốn</label>{numInput(compareCost, setCompareCost, { suffix: '₫', min: 0 })}</div>
          <div><label className="block text-[10px] text-text-muted mb-1 font-semibold">Giá bán dự kiến</label>{numInput(compareSale, setCompareSale, { suffix: '₫', min: 0 })}</div>
        </div>
        {comparison && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-border-muted/50"><th className="text-left px-4 py-2.5 font-semibold text-text-muted">Kênh</th><th className="text-center px-4 py-2.5 font-semibold text-text-muted">Ads %</th><th className="text-center px-4 py-2.5 font-semibold text-text-muted">Phí sàn</th><th className="text-center px-4 py-2.5 font-semibold text-text-muted">Tổng CP</th><th className="text-right px-4 py-2.5 font-semibold text-text-muted">Lợi nhuận</th><th className="text-right px-4 py-2.5 font-semibold text-text-muted">Margin</th></tr></thead>
                <tbody>
                  {comparison.results.map(r => {
                    const info = CHANNEL_LABELS[r.channel]; const isBest = r.channel === comparison.bestChannel; const ch = config.channels[r.channel];
                    return (<tr key={r.channel} className={`border-b border-border-muted/20 transition-colors ${isBest ? 'bg-green-500/5' : 'hover:bg-bg-app/40'}`}><td className="px-4 py-2.5 font-semibold text-text-main">{info.emoji} {info.label} {isBest && <span className="text-[9px] text-green-400 ml-1">💚 Tốt nhất</span>}</td><td className="px-4 py-2.5 text-center text-text-muted">{(ch.adRate * 100).toFixed(0)}%</td><td className="px-4 py-2.5 text-center text-text-muted">{(ch.platformFee * 100).toFixed(0)}%</td><td className="px-4 py-2.5 text-center text-text-muted">{((ch.adRate + ch.platformFee) * 100).toFixed(0)}%</td><td className={`px-4 py-2.5 text-right font-semibold ${r.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>{r.profit >= 0 ? '+' : ''}{formatVND(r.profit)}</td><td className={`px-4 py-2.5 text-right font-bold ${isBest ? 'text-green-400' : r.margin >= 0.30 ? 'text-green-400' : r.margin >= 0.10 ? 'text-amber-400' : 'text-red-400'}`}>{formatPercent(r.margin)}</td></tr>);
                  })}
                </tbody>
              </table>
            </div>
            <div className="p-3 bg-primary/5 border border-primary/10 rounded-xl text-xs text-text-muted">
              <span className="text-primary font-semibold">💡 Gợi ý:</span>{' '}
              Với sản phẩm này, bán qua <span className="font-bold text-text-main">{CHANNEL_LABELS[comparison.bestChannel].label}</span> lợi nhất ({formatPercent(comparison.results.find(r => r.channel === comparison.bestChannel)!.margin)}),
              kém nhất là <span className="font-bold text-text-main">{CHANNEL_LABELS[comparison.results.reduce((a, b) => a.margin < b.margin ? a : b).channel].label}</span> ({formatPercent(comparison.results.reduce((a, b) => a.margin < b.margin ? a : b).margin)}).
            </div>
          </>
        )}
      </div>
    </div>
  );
}
