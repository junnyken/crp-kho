import { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, Package, BarChart3, RefreshCw,
  Search, ArrowUpRight, ArrowDownRight, Target, Loader2,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';
import { formatVND } from '../../utils/format';
import DateRangePicker, { getPresetRange } from '../../components/ui/DateRangePicker';
import {
  getProfitSummary, getDailyProfitData,
  getCategoryMargins, getProductProfitTable,
} from '../../services/profit.service.js';

// ─── Period presets ───────────────────────────────────────

function getPresetDates(preset: string): [string, string] {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const startOf = (d: Date) => d.toISOString().slice(0, 10);

  switch (preset) {
    case 'today': return [today, today + 'T23:59:59'];
    case '7d': { const d = new Date(now); d.setDate(d.getDate() - 7); return [startOf(d), now.toISOString()]; }
    case 'month': { const d = new Date(now.getFullYear(), now.getMonth(), 1); return [startOf(d), now.toISOString()]; }
    case 'last_month': { const s = new Date(now.getFullYear(), now.getMonth() - 1, 1); const e = new Date(now.getFullYear(), now.getMonth(), 0); return [startOf(s), startOf(e) + 'T23:59:59']; }
    case 'quarter': { const qm = Math.floor(now.getMonth() / 3) * 3; const d = new Date(now.getFullYear(), qm, 1); return [startOf(d), now.toISOString()]; }
    case 'year': { const d = new Date(now.getFullYear(), 0, 1); return [startOf(d), now.toISOString()]; }
    default: return [today, now.toISOString()];
  }
}

const PERIODS = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7d', label: '7 ngày' },
  { key: 'month', label: 'Tháng này' },
  { key: 'last_month', label: 'Tháng trước' },
  { key: 'quarter', label: 'Quý này' },
  { key: 'year', label: 'Năm này' },
  { key: 'custom', label: 'Tuỳ chọn' },
];

const CHANNELS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'Facebook', label: 'Facebook' },
  { key: 'Zalo', label: 'Zalo' },
  { key: 'Shopee', label: 'Shopee' },
  { key: 'Website', label: 'Website' },
];

// ─── Custom tooltip ───────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-card border border-border-muted rounded-xl p-3 shadow-xl text-xs space-y-1">
      <p className="font-semibold text-text-main">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {formatVND(p.value)}</p>
      ))}
      {payload.length >= 2 && payload[0].value > 0 && (
        <p className="text-text-muted">Margin: {((payload[1].value / payload[0].value) * 100).toFixed(1)}%</p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════

export default function ProfitReportPage() {
  const [initFrom, initTo] = getPresetRange('30d');
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  const [channel, setChannel] = useState('all');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'profit' | 'revenue' | 'margin'>('profit');

  // Data states
  const [summary, setSummary] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [catData, setCatData] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  const loadData = async () => {
    setLoading(true);
    const df = dateFrom;
    const dt = dateTo + 'T23:59:59';
    const [s, c, cat, prod] = await Promise.all([
      getProfitSummary(df, dt, channel),
      getDailyProfitData(df, dt, channel),
      getCategoryMargins(df, dt),
      getProductProfitTable(df, dt, channel),
    ]);
    if (s.success) setSummary(s.data);
    if (c.success) setChartData(c.data || []);
    if (cat.success) setCatData(cat.data || []);
    if (prod.success) setProducts(prod.data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [dateFrom, dateTo, channel]);

  const TARGET_MARGIN = 0.30;

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q));
    }
    list.sort((a, b) => sortBy === 'margin' ? b.margin - a.margin : sortBy === 'revenue' ? b.revenue - a.revenue : b.profit - a.profit);
    return list;
  }, [products, search, sortBy]);

  const marginColor = (m: number) => m >= TARGET_MARGIN ? 'text-green-400' : m >= 0.20 ? 'text-amber-400' : 'text-red-400';
  const marginBg = (m: number) => m >= TARGET_MARGIN ? 'bg-green-500/5' : m >= 0.20 ? '' : 'bg-red-500/5';
  const barColor = (m: number) => m >= TARGET_MARGIN ? '#4ade80' : m >= 0.20 ? '#fbbf24' : '#f87171';

  function ChangeArrow({ val }: { val: number }) {
    if (!val || !isFinite(val)) return <span className="text-text-muted text-[10px]">—</span>;
    const up = val >= 0;
    return (
      <span className={`flex items-center gap-0.5 text-[10px] font-semibold ${up ? 'text-green-400' : 'text-red-400'}`}>
        {up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
        {(Math.abs(val) * 100).toFixed(1)}% vs kỳ trước
      </span>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <h1 className="text-xl font-bold text-text-main">💰 Báo cáo lợi nhuận thực tế</h1>

      {/* ─── Filters ─── */}
      <div className="card !py-3 space-y-3">
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5">
            {CHANNELS.map(c => (
              <button key={c.key} onClick={() => setChannel(c.key)}
                className={`px-2.5 py-1.5 text-[10px] font-semibold rounded-lg transition-all cursor-pointer ${channel === c.key ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-bg-app border border-border-muted text-text-muted'}`}>
                {c.label}
              </button>
            ))}
          </div>
          <button onClick={loadData} className="p-2 rounded-lg bg-bg-app border border-border-muted text-text-muted hover:text-primary transition-colors cursor-pointer ml-auto"><RefreshCw size={14} /></button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 size={28} className="animate-spin text-primary" /><span className="ml-3 text-sm text-text-muted">Đang tải dữ liệu...</span></div>
      ) : (
        <>
          {/* ─── KPI Cards ─── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card !py-4 space-y-1">
              <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center"><DollarSign size={14} className="text-blue-400" /></div><span className="text-[10px] text-text-muted font-semibold">💰 Doanh thu</span></div>
              <p className="text-xl font-bold text-text-main">{formatVND(summary?.revenue || 0)}</p>
              <ChangeArrow val={summary?.revenueChange} />
            </div>
            <div className="card !py-4 space-y-1">
              <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center"><Package size={14} className="text-amber-400" /></div><span className="text-[10px] text-text-muted font-semibold">📦 Giá vốn</span></div>
              <p className="text-xl font-bold text-text-main">{formatVND(summary?.cogs || 0)}</p>
              <span className="text-[10px] text-text-muted">{summary?.revenue ? ((summary.cogs / summary.revenue) * 100).toFixed(1) : 0}% doanh thu</span>
            </div>
            <div className="card !py-4 space-y-1">
              <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center"><TrendingUp size={14} className="text-green-400" /></div><span className="text-[10px] text-text-muted font-semibold">✅ Lợi nhuận gộp</span></div>
              <p className={`text-xl font-bold ${(summary?.grossProfit || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatVND(summary?.grossProfit || 0)}</p>
              <ChangeArrow val={summary?.profitChange} />
            </div>
            <div className="card !py-4 space-y-1">
              <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"><BarChart3 size={14} className="text-primary" /></div><span className="text-[10px] text-text-muted font-semibold">📊 Margin thực</span></div>
              <p className={`text-xl font-bold ${marginColor(summary?.margin || 0)}`}>{((summary?.margin || 0) * 100).toFixed(1)}%</p>
              <span className="text-[10px] text-text-muted">vs mục tiêu: {(TARGET_MARGIN * 100).toFixed(0)}%</span>
            </div>
          </div>

          {/* ─── Chart 1: Revenue & Profit over time ─── */}
          {chartData.length > 0 && (
            <div className="card space-y-3">
              <h2 className="text-sm font-bold text-text-main">📈 Doanh thu & Lợi nhuận theo thời gian</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C8E600" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#C8E600" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fill: '#8b949e', fontSize: 10 }} tickFormatter={(v: string) => v.slice(5)} />
                    <YAxis tick={{ fill: '#8b949e', fontSize: 10 }} tickFormatter={(v: number) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : String(v)} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke="#60a5fa" fill="transparent" strokeWidth={2} />
                    <Area type="monotone" dataKey="profit" name="Lợi nhuận" stroke="#C8E600" fill="url(#profitGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ─── Chart 2: Category margins ─── */}
          {catData.length > 0 && (
            <div className="card space-y-3">
              <h2 className="text-sm font-bold text-text-main">📊 Margin thực tế theo danh mục</h2>
              <div style={{ height: Math.max(catData.length * 48, 120) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={catData} layout="vertical" margin={{ top: 5, right: 40, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#8b949e', fontSize: 10 }} domain={[0, 1]} tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`} />
                    <YAxis type="category" dataKey="name" tick={{ fill: '#c9d1d9', fontSize: 11 }} width={120} />
                    <ReferenceLine x={TARGET_MARGIN} stroke="#C8E600" strokeDasharray="6 4" strokeWidth={2} label={{ value: `${(TARGET_MARGIN * 100).toFixed(0)}%`, fill: '#C8E600', fontSize: 10, position: 'top' }} />
                    <Bar dataKey="margin" radius={[0, 6, 6, 0]} barSize={20}>
                      {catData.map((entry: any, i: number) => (
                        <Cell key={i} fill={barColor(entry.margin)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ─── Product profit table ─── */}
          <div className="card !p-0 overflow-hidden">
            <div className="px-5 py-3 border-b border-border-muted/50 flex flex-wrap items-center gap-3">
              <h2 className="text-sm font-bold text-text-main flex-1">📋 Lợi nhuận theo sản phẩm</h2>
              <div className="relative max-w-xs">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm SP..." className="pl-8 pr-3 py-1.5 bg-bg-app border border-border-muted rounded-lg text-xs text-text-main w-48 focus:outline-none focus:border-primary/50" />
              </div>
              <div className="flex gap-1">
                {(['profit', 'revenue', 'margin'] as const).map(s => (
                  <button key={s} onClick={() => setSortBy(s)}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer transition-all ${sortBy === s ? 'bg-primary/20 text-primary' : 'text-text-muted hover:text-text-main'}`}>
                    {s === 'profit' ? 'Lợi nhuận' : s === 'revenue' ? 'Doanh thu' : 'Margin'}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-border-muted/50">
                  <th className="text-left px-5 py-2 font-semibold text-text-muted">Tên SP</th>
                  <th className="text-left px-3 py-2 font-semibold text-text-muted">SKU</th>
                  <th className="text-center px-3 py-2 font-semibold text-text-muted">SL bán</th>
                  <th className="text-right px-3 py-2 font-semibold text-text-muted">Doanh thu</th>
                  <th className="text-right px-3 py-2 font-semibold text-text-muted">Giá vốn</th>
                  <th className="text-right px-3 py-2 font-semibold text-text-muted">Lợi nhuận</th>
                  <th className="text-right px-5 py-2 font-semibold text-text-muted">Margin</th>
                </tr></thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-10 text-text-muted">Không có dữ liệu</td></tr>
                  ) : filteredProducts.map((p, i) => {
                    const topPct = filteredProducts.length > 4 ? filteredProducts.length * 0.2 : 1;
                    const bottomPct = filteredProducts.length - topPct;
                    const rowBg = i < topPct ? 'bg-green-500/[0.03]' : i >= bottomPct ? 'bg-red-500/[0.03]' : '';
                    return (
                      <tr key={p.id} className={`border-b border-border-muted/20 hover:bg-bg-app/50 transition-colors ${rowBg}`}>
                        <td className="px-5 py-2.5 font-medium text-text-main max-w-[200px] truncate">{p.name}</td>
                        <td className="px-3 py-2.5 font-mono text-text-muted">{p.sku}</td>
                        <td className="px-3 py-2.5 text-center text-text-muted">{p.quantitySold}</td>
                        <td className="px-3 py-2.5 text-right text-text-main">{formatVND(p.revenue)}</td>
                        <td className="px-3 py-2.5 text-right text-text-muted">{formatVND(p.cogs)}</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-green-400">{formatVND(p.profit)}</td>
                        <td className={`px-5 py-2.5 text-right font-bold ${marginColor(p.margin)}`}>{(p.margin * 100).toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ─── Theory vs Actual ─── */}
          {summary && (
            <div className="card space-y-3">
              <h2 className="text-sm font-bold text-text-main flex items-center gap-2"><Target size={14} className="text-primary" /> Phân tích chênh lệch: Lý thuyết vs Thực tế</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border-muted/50">
                    <th className="text-left py-2 px-3 font-semibold text-text-muted"></th>
                    <th className="text-right py-2 px-3 font-semibold text-text-muted">Lý thuyết</th>
                    <th className="text-right py-2 px-3 font-semibold text-text-muted">Thực tế</th>
                    <th className="text-right py-2 px-3 font-semibold text-text-muted">Chênh lệch</th>
                  </tr></thead>
                  <tbody>
                    <tr className="border-b border-border-muted/20">
                      <td className="py-2 px-3 text-text-muted">Margin</td>
                      <td className="py-2 px-3 text-right text-text-main font-semibold">{(TARGET_MARGIN * 100).toFixed(0)}%</td>
                      <td className="py-2 px-3 text-right text-text-main font-semibold">{((summary.margin || 0) * 100).toFixed(1)}%</td>
                      <td className={`py-2 px-3 text-right font-bold ${(summary.margin - TARGET_MARGIN) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {(((summary.margin || 0) - TARGET_MARGIN) * 100).toFixed(1)}%
                      </td>
                    </tr>
                    <tr className="border-b border-border-muted/20">
                      <td className="py-2 px-3 text-text-muted">Lợi nhuận</td>
                      <td className="py-2 px-3 text-right text-text-main font-semibold">{formatVND(Math.round((summary.revenue || 0) * TARGET_MARGIN))}</td>
                      <td className="py-2 px-3 text-right text-text-main font-semibold">{formatVND(summary.grossProfit || 0)}</td>
                      <td className={`py-2 px-3 text-right font-bold ${(summary.grossProfit - summary.revenue * TARGET_MARGIN) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {formatVND(Math.round((summary.grossProfit || 0) - (summary.revenue || 0) * TARGET_MARGIN))}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
