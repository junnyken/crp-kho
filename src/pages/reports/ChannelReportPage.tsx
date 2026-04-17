import { useState, useEffect, useMemo } from 'react';
import {
  RefreshCw, Loader2, TrendingUp, ShoppingCart, Target,
  ChevronDown, ChevronUp, Lightbulb,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, ReferenceLine,
} from 'recharts';
import { formatVND } from '../../utils/format';
import {
  getChannelPerformance, getChannelTrend,
  generateChannelRecommendations, CHANNEL_COLORS,
} from '../../services/channel.service.js';

function getPresetDates(preset: string): [string, string] {
  const now = new Date();
  const startOf = (d: Date) => d.toISOString().slice(0, 10);
  switch (preset) {
    case '7d': { const d = new Date(now); d.setDate(d.getDate() - 7); return [startOf(d), now.toISOString()]; }
    case 'month': { const d = new Date(now.getFullYear(), now.getMonth(), 1); return [startOf(d), now.toISOString()]; }
    case 'last_month': { const s = new Date(now.getFullYear(), now.getMonth() - 1, 1); const e = new Date(now.getFullYear(), now.getMonth(), 0); return [startOf(s), startOf(e) + 'T23:59:59']; }
    case 'quarter': { const qm = Math.floor(now.getMonth() / 3) * 3; const d = new Date(now.getFullYear(), qm, 1); return [startOf(d), now.toISOString()]; }
    default: { const d = new Date(now); d.setDate(d.getDate() - 30); return [startOf(d), now.toISOString()]; }
  }
}

const PERIODS = [
  { key: '7d', label: '7 ngày' },
  { key: 'month', label: 'Tháng này' },
  { key: 'last_month', label: 'Tháng trước' },
  { key: 'quarter', label: 'Quý này' },
  { key: '30d', label: '30 ngày' },
];

function PieTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-bg-card border border-border-muted rounded-xl p-3 shadow-xl text-xs">
      <p className="font-semibold" style={{ color: d.payload.color }}>{d.name}</p>
      <p className="text-text-main">{formatVND(d.value)}</p>
      <p className="text-text-muted">{((d.payload.pct || 0) * 100).toFixed(1)}%</p>
    </div>
  );
}

function BarTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-card border border-border-muted rounded-xl p-3 shadow-xl text-xs space-y-1">
      <p className="font-semibold text-text-main">{label}</p>
      {payload.map((p: any) => <p key={p.name} style={{ color: p.fill || p.color }}>{p.name}: {(p.value * 100).toFixed(1)}%</p>)}
    </div>
  );
}

export default function ChannelReportPage() {
  const [period, setPeriod] = useState('month');
  const [loading, setLoading] = useState(true);
  const [channels, setChannels] = useState<any[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [trend, setTrend] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [visibleLines, setVisibleLines] = useState<Record<string, boolean>>({ Facebook: true, Zalo: true, Shopee: true, Website: true });

  const [dateFrom, dateTo] = useMemo(() => getPresetDates(period), [period]);

  const loadData = async () => {
    setLoading(true);
    const [perf, tr] = await Promise.all([
      getChannelPerformance(dateFrom, dateTo),
      getChannelTrend(dateFrom, dateTo),
    ]);
    if (perf.success) { setChannels(perf.data?.channels || []); setTotalRevenue(perf.data?.totalRevenue || 0); }
    if (tr.success) setTrend(tr.data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [dateFrom, dateTo]);

  const recommendations = useMemo(() => generateChannelRecommendations(channels), [channels]);

  const pieData = useMemo(() => channels.filter(c => c.revenue > 0).map(c => ({
    name: c.channel, value: c.revenue, color: c.color,
    pct: totalRevenue > 0 ? c.revenue / totalRevenue : 0,
  })), [channels, totalRevenue]);

  const marginData = useMemo(() => channels.map(c => ({
    channel: c.channel, margin: c.margin, target: 0.30,
    fill: c.margin >= 0.30 ? '#4ade80' : c.margin >= 0.20 ? '#fbbf24' : '#f87171',
  })), [channels]);

  const marginColor = (m: number) => m >= 0.30 ? 'text-green-400' : m >= 0.20 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold text-text-main">📊 Báo cáo theo kênh bán hàng</h1>
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            {PERIODS.map(p => (
              <button key={p.key} onClick={() => setPeriod(p.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${period === p.key ? 'bg-primary text-black' : 'bg-bg-app border border-border-muted text-text-muted'}`}>
                {p.label}
              </button>
            ))}
          </div>
          <button onClick={loadData} className="p-2 rounded-lg bg-bg-app border border-border-muted text-text-muted hover:text-primary transition-colors cursor-pointer"><RefreshCw size={14} /></button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 size={28} className="animate-spin text-primary" /><span className="ml-3 text-sm text-text-muted">Đang tải...</span></div>
      ) : (
        <>
          {/* ═══ Channel Cards ═══ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {channels.map(ch => {
              const isExpanded = expanded === ch.channel;
              return (
                <div key={ch.channel} className={`card !py-4 space-y-2 cursor-pointer transition-all hover:border-${ch.channel === 'Facebook' ? 'blue' : ch.channel === 'Zalo' ? 'cyan' : ch.channel === 'Shopee' ? 'orange' : 'purple'}-500/30`}
                  onClick={() => setExpanded(isExpanded ? null : ch.channel)}
                  style={{ borderLeftWidth: 4, borderLeftColor: ch.color }}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold" style={{ color: ch.color }}>{ch.emoji} {ch.channel}</p>
                    {isExpanded ? <ChevronUp size={14} className="text-text-muted" /> : <ChevronDown size={14} className="text-text-muted" />}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between"><span className="text-text-muted">Doanh thu:</span><span className="font-bold text-text-main">{formatVND(ch.revenue)}</span></div>
                    <div className="flex justify-between"><span className="text-text-muted">Đơn hàng:</span><span className="text-text-main">{ch.orders} đơn</span></div>
                    <div className="flex justify-between"><span className="text-text-muted">Margin:</span><span className={`font-bold ${marginColor(ch.margin)}`}>{(ch.margin * 100).toFixed(1)}%</span></div>
                    <div className="flex justify-between"><span className="text-text-muted">AOV:</span><span className="text-text-main">{formatVND(Math.round(ch.aov))}/đơn</span></div>
                    <div className="flex justify-between"><span className="text-text-muted">Top SP:</span><span className="text-primary text-[10px] truncate max-w-[120px]">{ch.topProduct}</span></div>
                  </div>
                  {isExpanded && (
                    <div className="pt-2 mt-2 border-t border-border-muted/30 space-y-1">
                      <p className="text-[10px] text-text-muted font-semibold">Chi tiết</p>
                      <div className="flex justify-between text-[10px]"><span className="text-text-muted">Giá vốn:</span><span className="text-text-main">{formatVND(ch.cogs)}</span></div>
                      <div className="flex justify-between text-[10px]"><span className="text-text-muted">Lợi nhuận:</span><span className="text-green-400 font-bold">{formatVND(ch.profit)}</span></div>
                      <div className="flex justify-between text-[10px]"><span className="text-text-muted">% tổng DT:</span><span className="text-text-main">{totalRevenue > 0 ? ((ch.revenue / totalRevenue) * 100).toFixed(1) : 0}%</span></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ═══ Charts Row ═══ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Donut */}
            <div className="card space-y-3">
              <h2 className="text-sm font-bold text-text-main">🍩 Doanh thu theo kênh</h2>
              <div className="h-64 flex items-center">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" nameKey="name" stroke="none">
                        {pieData.map((e: any, i: number) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip content={<PieTooltip />} />
                      <Legend formatter={(v: string, entry: any) => <span className="text-xs text-text-muted">{v}</span>} />
                      <text x="50%" y="48%" textAnchor="middle" fill="#c9d1d9" fontSize={10}>Tổng</text>
                      <text x="50%" y="56%" textAnchor="middle" fill="#c9d1d9" fontWeight="bold" fontSize={12}>{formatVND(totalRevenue)}</text>
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p className="text-sm text-text-muted text-center w-full">Không có dữ liệu</p>}
              </div>
            </div>

            {/* Margin Bar */}
            <div className="card space-y-3">
              <h2 className="text-sm font-bold text-text-main">📊 Margin thực tế theo kênh</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={marginData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="channel" tick={{ fill: '#8b949e', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#8b949e', fontSize: 10 }} domain={[0, 0.6]} tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`} />
                    <ReferenceLine y={0.30} stroke="#C8E600" strokeDasharray="6 4" strokeWidth={2} label={{ value: '30%', fill: '#C8E600', fontSize: 10, position: 'right' }} />
                    <Tooltip content={<BarTooltip />} />
                    <Bar dataKey="margin" name="Margin" radius={[6, 6, 0, 0]} barSize={40}>
                      {marginData.map((e: any, i: number) => <Cell key={i} fill={e.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Trend Line */}
          {trend.length > 0 && (
            <div className="card space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-text-main">📈 Xu hướng doanh thu theo kênh</h2>
                <div className="flex gap-2">
                  {Object.entries(CHANNEL_COLORS as Record<string, string>).map(([ch, color]) => (
                    <button key={ch} onClick={() => setVisibleLines(prev => ({ ...prev, [ch]: !prev[ch] }))}
                      className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-all ${visibleLines[ch] ? 'opacity-100' : 'opacity-30'}`}>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fill: '#8b949e', fontSize: 10 }} tickFormatter={(v: string) => v.slice(5)} />
                    <YAxis tick={{ fill: '#8b949e', fontSize: 10 }} tickFormatter={(v: number) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : String(v)} />
                    <Tooltip contentStyle={{ background: '#1C2128', border: '1px solid #30363d', borderRadius: 12, fontSize: 11 }} />
                    {Object.entries(CHANNEL_COLORS as Record<string, string>).map(([ch, color]) => (
                      visibleLines[ch] && <Line key={ch} type="monotone" dataKey={ch} stroke={color} strokeWidth={2} dot={false} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <div className="card space-y-3">
              <h2 className="text-sm font-bold text-text-main flex items-center gap-2"><Lightbulb size={14} className="text-primary" /> Gợi ý tối ưu kênh bán</h2>
              <div className="space-y-2">
                {recommendations.map((r: any, i: number) => (
                  <div key={i} className={`p-3 rounded-xl text-xs leading-relaxed ${r.type === 'warning' ? 'bg-amber-500/5 border-l-4 border-amber-500' : r.type === 'success' ? 'bg-green-500/5 border-l-4 border-green-500' : r.type === 'tip' ? 'bg-primary/5 border-l-4 border-primary' : 'bg-bg-app border-l-4 border-border-muted'}`}>
                    <span className="text-text-main">{r.icon} {r.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
