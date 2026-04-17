import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, DollarSign, ShoppingCart, Users, Download, BarChart3,
  CheckCircle, CreditCard, AlertTriangle,
} from 'lucide-react';
import StatsCard from '../../components/ui/StatsCard';
import RankBadge from '../../components/ui/RankBadge';
import DateRangePicker, { getPresetRange } from '../../components/ui/DateRangePicker';
import { formatVND, formatCompact } from '../../utils/format';
import { getDashboardKPIs, getRevenueChartData, getTopEntities, getInventoryStats, getProfitReport } from '../../services/analytics.service.js';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, Area, AreaChart,
  XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell,
  BarChart as RBarChart,
} from 'recharts';

type Timeframe = 'week' | 'month' | 'year' | 'custom';
type TopTab = 'customers' | 'products';

const timeframes: { value: Timeframe; label: string }[] = [
  { value: 'week', label: 'Theo Tuần' },
  { value: 'month', label: 'Theo Tháng' },
  { value: 'year', label: 'Theo Năm' },
  { value: 'custom', label: 'Tùy chọn' },
];

function DarkTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-card border border-border-muted rounded-xl px-4 py-3 shadow-xl">
      <p className="text-xs text-text-muted mb-1.5 font-semibold">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-xs flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color || p.stroke }} />
          <span className="text-text-muted">{p.name}:</span>
          <span className="font-bold text-text-main">{typeof p.value === 'number' && p.value > 1000 ? formatVND(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [initFrom, initTo] = getPresetRange('30d');
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  const [topTab, setTopTab] = useState<TopTab>('customers');
  const [loading, setLoading] = useState(true);

  // States
  const [kpis, setKpis] = useState<any>({});
  const [chartData, setChartData] = useState<any[]>([]);
  const [topCust, setTopCust] = useState<any[]>([]);
  const [topProd, setTopProd] = useState<any[]>([]);
  const [catData, setCatData] = useState<any[]>([]);
  const [catTotal, setCatTotal] = useState(0);
  const [channelData, setChannelData] = useState<any[]>([]);
  const [rankDistribution, setRankDistribution] = useState<any[]>([]);
  const [profitData, setProfitData] = useState<any>({});
  const [lowMarginProducts, setLowMarginProducts] = useState<any[]>([]);

  const totalCustCount = rankDistribution.reduce((s, r) => s + r.value, 0);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      
      const start = dateFrom;
      const end = dateTo;

      // Calculate timeframe string for chart RPC
      const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000);
      const tfStr = diff <= 1 ? '1d' : diff <= 7 ? '7d' : diff <= 30 ? '30d' : diff <= 90 ? '90d' : '365d';

      const [kpiRes, chartRes, topRes, invRes, profitRes] = await Promise.all([
        getDashboardKPIs(start, end),
        getRevenueChartData(tfStr),
        getTopEntities(10, start, end),
        getInventoryStats(),
        getProfitReport(start, end)
      ]);

      // getDashboardKPIs may return an object or an array depending on RPC
      if (kpiRes) {
        const d = Array.isArray(kpiRes) ? (kpiRes.length > 0 ? kpiRes[0] : {}) : kpiRes;
        setKpis(d);
      }
      // Map chart format
      setChartData((chartRes || []).map((c: any) => ({
        label: c.period,
        revenue: c.revenue,
        profit: c.profit,
        orders: c.orders,
        avg_order: c.avg_order
      })));

      if (topRes) {
        setTopCust(topRes.top_customers || []);
        setTopProd((topRes.top_products || []).map((p: any) => ({
          ...p,
          margin: p.revenue ? Math.round((p.profit / p.revenue) * 100) : 0
        })));
        
        const channels = topRes.top_channels || [];
        const totalChannelRev = channels.reduce((s: number, c: any) => s + c.revenue, 0) || 1;
        setChannelData(channels.map((c: any, i: number) => ({
          channel: c.channel,
          revenue: c.revenue,
          orders: c.orders,
          pct: Math.round((c.revenue / totalChannelRev) * 100),
          color: ['#C8E600', '#3B82F6', '#22C55E', '#8B5CF6'][i % 4]
        })));

        const ranks = topRes.customer_ranks || [];
        setRankDistribution(ranks.map((r: any, i: number) => ({
          name: r.rank_name,
          value: r.count,
          color: ['#67E8F9', '#F59E0B', '#94A3B8', '#CD7F32'][i % 4]
        })));
      }

      if (invRes) {
        setCatData((invRes.byCategory || []).map((c: any, i: number) => ({
          name: c.name,
          value: c.value,
          color: ['#C8E600', '#22C55E', '#3B82F6', '#F59E0B', '#EC4899', '#8B5CF6'][i % 6]
        })));
        setCatTotal(invRes.totalValue || 0);
      }

      if (profitRes && profitRes.length > 0) {
        const pr = profitRes[0];
        setProfitData({
          grossRev: pr.gross_revenue || 0,
          cogs: pr.cogs || 0,
          grossProfit: pr.gross_profit || 0,
          marginPct: pr.margin_pct || 0
        });
        
        setLowMarginProducts((pr.low_margin_products || []).map((p: any) => ({
          ...p,
          margin: p.revenue ? Math.round((p.profit / p.revenue) * 100) : 0
        })));
      }

    } catch (error) {
      console.error('Lỗi khi tải dữ liệu analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return (
    <div className={`space-y-5 transition-opacity duration-300 ${loading ? 'opacity-50' : 'opacity-100'} animate-fade-in`}>
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-xl font-bold text-text-main">Thống kê & Báo cáo</h1>
          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-card border border-border-muted rounded-lg text-[11px] font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer"><Download size={12} /> Xuất báo cáo</button>
        </div>
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
      </div>

      {/* S1 — KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatsCard icon={DollarSign} title="Doanh thu" value={formatCompact(kpis.revenue_current || kpis.total_revenue || 0)} delta={kpis.revenue_delta || '0%'} deltaType={(kpis.revenue_delta || '').startsWith('-') ? 'down' : 'up'} />
        <StatsCard icon={TrendingUp} title="Lợi nhuận gộp" value={formatCompact(kpis.profit_current || kpis.total_profit || 0)} delta={kpis.profit_delta || '0%'} deltaType={(kpis.profit_delta || '').startsWith('-') ? 'down' : 'up'} iconColor="text-success" />
        <StatsCard icon={ShoppingCart} title="Tổng đơn" value={kpis.orders_current || kpis.total_orders || 0} delta={kpis.orders_delta || '0'} deltaType={(kpis.orders_delta || '').startsWith('-') ? 'down' : 'up'} iconColor="text-info" />
        <StatsCard icon={CheckCircle} title="Thành công %" value={`${kpis.orders_completed && kpis.orders_current ? Math.round(kpis.orders_completed / kpis.orders_current * 100) : (kpis.completion_rate || 0)}%`} iconColor="text-success" />
        <StatsCard icon={Users} title="Khách mới" value={kpis.new_customers || 0} iconColor="text-[#8B5CF6]" />
        <StatsCard icon={CreditCard} title="Công nợ" value={formatCompact(kpis.total_debt || 0)} iconColor="text-warning" />
      </div>

      {/* S2 — Revenue Chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="text-sm font-semibold text-text-main flex items-center gap-2"><BarChart3 size={14} className="text-primary" /> Doanh thu & Lợi nhuận</h3>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Doanh thu</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-success" /> Lợi nhuận</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-warning" /> TB/đơn</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={360}>
          <ComposedChart data={chartData} barCategoryGap="18%">
            <defs>
              <linearGradient id="anlGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C8E600" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#C8E600" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2D333B" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#768390', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatCompact} tick={{ fill: '#768390', fontSize: 10 }} axisLine={false} tickLine={false} width={50} />
            <Tooltip content={<DarkTooltip />} cursor={{ fill: '#C8E60008' }} />
            <Bar dataKey="revenue" name="Doanh thu" fill="url(#anlGrad)" radius={[5, 5, 0, 0]} maxBarSize={28} />
            <Bar dataKey="profit" name="Lợi nhuận" fill="#22C55E" opacity={0.8} radius={[5, 5, 0, 0]} maxBarSize={28} />
            <Line dataKey="avg_order" name="TB/đơn" type="monotone" stroke="#F59E0B" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* S3 — Breakdowns: Channel + Category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Channel */}
        <div className="card">
          <h3 className="text-sm font-semibold text-text-main mb-4">Doanh thu theo kênh bán</h3>
          <div className="space-y-3">
            {channelData.map(ch => (
              <div key={ch.channel}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-text-main font-medium">{ch.channel}</span>
                  <span className="text-xs text-text-muted">{ch.orders} đơn · <span className="text-primary font-bold">{formatCompact(ch.revenue)}</span></span>
                </div>
                <div className="h-5 bg-bg-app rounded-md overflow-hidden relative">
                  <div className="h-full rounded-md transition-all duration-500 flex items-center px-2" style={{ width: `${ch.pct}%`, background: ch.color }}>
                    <span className="text-[9px] font-bold text-black">{ch.pct}%</span>
                  </div>
                </div>
              </div>
            ))}
            {channelData.length === 0 && <p className="text-xs text-text-muted text-center py-4">Chưa có dữ liệu theo kênh</p>}
          </div>
        </div>

        {/* Category Donut */}
        <div className="card">
          <h3 className="text-sm font-semibold text-text-main mb-4">Giá trị kho theo danh mục</h3>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={180} height={180}>
              <PieChart>
                <Pie data={catData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" stroke="none">
                  {catData.map(c => <Cell key={c.name} fill={c.color} />)}
                </Pie>
                <text x="50%" y="48%" textAnchor="middle" fill="#768390" fontSize={9}>Tổng giá trị</text>
                <text x="50%" y="58%" textAnchor="middle" fill="#E6EDF3" fontSize={13} fontWeight="bold">{formatCompact(catTotal)}</text>
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2.5 flex-1 max-h-[180px] overflow-y-auto pr-2 custom-scrollbar">
              {catData.map(c => (
                <div key={c.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: c.color }} />
                    <span className="text-xs text-text-muted truncate max-w-[80px]" title={c.name}>{c.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-text-main">{formatCompact(c.value)}</span>
                    <span className="text-[9px] text-text-muted ml-1">({catTotal ? Math.round(c.value / catTotal * 100) : 0}%)</span>
                  </div>
                </div>
              ))}
              {catData.length === 0 && <p className="text-xs text-text-muted">Chưa có dữ liệu</p>}
            </div>
          </div>
        </div>
      </div>

      {/* S4 — Top Performers */}
      <div className="card !p-0 overflow-hidden">
        <div className="flex items-center border-b border-border-muted">
          {(['customers', 'products'] as TopTab[]).map(tab => (
            <button key={tab} onClick={() => setTopTab(tab)} className={`px-5 py-3 text-xs font-semibold cursor-pointer border-b-2 transition-all ${topTab === tab ? 'border-primary text-primary' : 'border-transparent text-text-muted hover:text-text-main'}`}>
              {tab === 'customers' ? '👥 Khách hàng' : '📦 Sản phẩm'}
            </button>
          ))}
          <div className="flex-1" />
          <button className="mr-4 flex items-center gap-1.5 px-2.5 py-1.5 bg-bg-app border border-border-muted rounded-lg text-[10px] font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer"><Download size={10} /> Excel</button>
        </div>
        <div className="overflow-x-auto min-h-[150px]">
          {topTab === 'customers' ? (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border-muted/50 whitespace-nowrap">
                <th className="text-left px-4 py-2.5 font-semibold text-text-muted w-10">#</th>
                <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Khách hàng</th>
                <th className="text-center px-4 py-2.5 font-semibold text-text-muted">Hạng VIP</th>
                <th className="text-center px-4 py-2.5 font-semibold text-text-muted hidden md:table-cell">Đơn hàng</th>
                <th className="text-right px-4 py-2.5 font-semibold text-text-muted">Tổng chi</th>
                <th className="text-right px-4 py-2.5 font-semibold text-text-muted hidden lg:table-cell">% Tổng DT</th>
              </tr></thead>
              <tbody>
                {topCust.length === 0 && <tr><td colSpan={6} className="text-center py-5 text-text-muted">Không có dữ liệu</td></tr>}
                {topCust.map((c, i) => (
                  <tr key={i} className="border-b border-border-muted/20 hover:bg-bg-app/40 transition-colors">
                    <td className="px-4 py-2.5"><span className={`w-5 h-5 inline-flex items-center justify-center rounded-full text-[9px] font-bold ${i < 3 ? 'bg-primary text-black' : 'bg-border-muted text-text-muted'}`}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</span></td>
                    <td className="px-4 py-2.5 whitespace-nowrap"><p className="font-medium text-text-main">{c.full_name || c.customer_name}</p><p className="text-[10px] text-text-muted">{c.phone}</p></td>
                    <td className="px-4 py-2.5 text-center"><RankBadge rank={c.rank} /></td>
                    <td className="px-4 py-2.5 text-center text-text-muted hidden md:table-cell">{c.order_count}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-primary whitespace-nowrap">{formatVND(c.total_spent)}</td>
                    <td className="px-4 py-2.5 text-right text-text-muted hidden lg:table-cell">{kpis.total_revenue ? ((c.total_spent / kpis.total_revenue) * 100).toFixed(1) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border-muted/50 whitespace-nowrap">
                <th className="text-left px-4 py-2.5 font-semibold text-text-muted w-10">#</th>
                <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Sản phẩm</th>
                <th className="text-center px-4 py-2.5 font-semibold text-text-muted">Đã bán</th>
                <th className="text-right px-4 py-2.5 font-semibold text-text-muted">Doanh thu</th>
                <th className="text-right px-4 py-2.5 font-semibold text-text-muted hidden md:table-cell">Lợi nhuận</th>
                <th className="text-right px-4 py-2.5 font-semibold text-text-muted">Margin</th>
              </tr></thead>
              <tbody>
                {topProd.length === 0 && <tr><td colSpan={6} className="text-center py-5 text-text-muted">Không có dữ liệu</td></tr>}
                {topProd.map((p, i) => (
                  <tr key={i} className="border-b border-border-muted/20 hover:bg-bg-app/40 transition-colors">
                    <td className="px-4 py-2.5"><span className={`w-5 h-5 inline-flex items-center justify-center rounded-full text-[9px] font-bold ${i < 3 ? 'bg-primary text-black' : 'bg-border-muted text-text-muted'}`}>{i + 1}</span></td>
                    <td className="px-4 py-2.5 whitespace-nowrap"><p className="font-medium text-text-main">{p.name || p.product_name}</p><p className="text-[10px] text-text-muted font-mono">{p.sku}</p></td>
                    <td className="px-4 py-2.5 text-center text-text-muted">{p.sold || p.total_sold} {p.unit}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-primary whitespace-nowrap">{formatVND(p.revenue || p.total_revenue)}</td>
                    <td className="px-4 py-2.5 text-right text-success hidden md:table-cell whitespace-nowrap">{formatVND(p.profit || p.total_profit)}</td>
                    <td className="px-4 py-2.5 text-right"><span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${p.margin > 20 ? 'bg-green-900/30 text-green-400' : p.margin > 10 ? 'bg-amber-900/30 text-amber-400' : 'bg-red-900/30 text-red-400'}`}>{p.margin}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* S5 — Profit Report */}
      <div className="card">
        <h3 className="text-sm font-semibold text-text-main mb-4 flex items-center gap-2"><TrendingUp size={14} className="text-success" /> Báo cáo lợi nhuận</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <div className="p-3 bg-bg-app rounded-xl text-center"><p className="text-[10px] text-text-muted mb-1">Doanh thu gộp</p><p className="text-lg font-bold text-text-main">{formatCompact(profitData.grossRev || 0)}</p></div>
          <div className="p-3 bg-bg-app rounded-xl text-center"><p className="text-[10px] text-text-muted mb-1">Giá vốn hàng bán</p><p className="text-lg font-bold text-red-400">{formatCompact(profitData.cogs || 0)}</p></div>
          <div className="p-3 bg-bg-app rounded-xl text-center"><p className="text-[10px] text-text-muted mb-1">Lợi nhuận gộp</p><p className="text-lg font-bold text-success">{formatCompact(profitData.grossProfit || 0)}</p></div>
          <div className="p-3 bg-bg-app rounded-xl text-center"><p className="text-[10px] text-text-muted mb-1">Margin</p><p className="text-lg font-bold text-primary">{profitData.marginPct || 0}%</p></div>
        </div>
        {/* Waterfall */}
        <div className="space-y-2 mb-5">
          <div className="flex items-center gap-3"><span className="text-xs text-text-muted w-28 shrink-0">Doanh thu</span><div className="flex-1 h-6 bg-bg-app rounded-md overflow-hidden"><div className="h-full bg-primary rounded-md" style={{ width: '100%' }} /></div><span className="text-xs font-bold text-text-main w-24 text-right">{formatCompact(profitData.grossRev || 0)}</span></div>
          <div className="flex items-center gap-3"><span className="text-xs text-text-muted w-28 shrink-0">Giá vốn</span><div className="flex-1 h-6 bg-bg-app rounded-md overflow-hidden"><div className="h-full bg-red-500/60 rounded-md" style={{ width: profitData.grossRev ? `${Math.round((profitData.cogs || 0) / profitData.grossRev * 100)}%` : '0%' }} /></div><span className="text-xs font-bold text-red-400 w-24 text-right">{formatCompact(profitData.cogs || 0)}</span></div>
          <div className="flex items-center gap-3"><span className="text-xs text-text-muted w-28 shrink-0">Lợi nhuận</span><div className="flex-1 h-6 bg-bg-app rounded-md overflow-hidden"><div className="h-full bg-green-500/60 rounded-md" style={{ width: `${profitData.marginPct || 0}%` }} /></div><span className="text-xs font-bold text-success w-24 text-right">{formatCompact(profitData.grossProfit || 0)}</span></div>
        </div>
        {/* Low margin products */}
        <div className="border-t border-border-muted pt-4">
          <h4 className="text-xs font-semibold text-text-muted mb-3 flex items-center gap-1"><AlertTriangle size={11} className="text-warning" /> Sản phẩm ký sinh / Lãi thấp (Margin &lt; 30%)</h4>
          <div className="overflow-x-auto min-h-[100px]">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border-muted/50">
                <th className="text-left px-3 py-2 font-semibold text-text-muted">Sản phẩm</th>
                <th className="text-left px-3 py-2 font-semibold text-text-muted">SKU</th>
                <th className="text-center px-3 py-2 font-semibold text-text-muted">Đã bán</th>
                <th className="text-right px-3 py-2 font-semibold text-text-muted">DT</th>
                <th className="text-right px-3 py-2 font-semibold text-text-muted">LN</th>
                <th className="text-right px-3 py-2 font-semibold text-text-muted">Margin</th>
              </tr></thead>
              <tbody>
                {lowMarginProducts.length === 0 && <tr><td colSpan={6} className="text-center py-4 text-text-muted">Hiệu suất tốt, không có sản phẩm bị thiếu hụt margin</td></tr>}
                {lowMarginProducts.filter((p: any) => p.margin < 30).slice(0, 8).map((p: any) => (
                  <tr key={p.sku || p.id} className="border-b border-border-muted/20">
                    <td className="px-3 py-2 text-text-main font-medium">{p.name || p.product_name}</td>
                    <td className="px-3 py-2 text-text-muted font-mono">{p.sku}</td>
                    <td className="px-3 py-2 text-center text-text-muted">{p.sold || p.total_sold}</td>
                    <td className="px-3 py-2 text-right text-text-muted whitespace-nowrap">{formatCompact(p.revenue || p.total_revenue)}</td>
                    <td className="px-3 py-2 text-right text-success whitespace-nowrap">{formatCompact(p.profit || p.total_profit)}</td>
                    <td className="px-3 py-2 text-right">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${p.margin < 0 ? 'bg-red-900/40 text-red-400' : p.margin < 5 ? 'bg-red-900/30 text-red-400' : p.margin < 10 ? 'bg-amber-900/30 text-amber-400' : p.margin < 15 ? 'bg-yellow-900/30 text-yellow-400' : 'bg-green-900/30 text-green-400'}`}>
                        {p.margin < 0 && '⚠ '}{p.margin}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* S6 — Customer Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Rank Distribution */}
        <div className="card">
          <h3 className="text-sm font-semibold text-text-main mb-4">Phân bổ hạng khách hàng</h3>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={170} height={170}>
              <PieChart>
                <Pie data={rankDistribution} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={4} dataKey="value" stroke="none">
                  {rankDistribution.map(r => <Cell key={r.name} fill={r.color} />)}
                </Pie>
                <text x="50%" y="48%" textAnchor="middle" fill="#768390" fontSize={9}>Tổng KH</text>
                <text x="50%" y="60%" textAnchor="middle" fill="#E6EDF3" fontSize={16} fontWeight="bold">{totalCustCount}</text>
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3 flex-1">
              {rankDistribution.map(r => (
                <div key={r.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm" style={{ background: r.color }} /><span className="text-xs text-text-muted">{r.name}</span></div>
                  <div className="text-right"><span className="text-xs font-bold text-text-main">{r.value}</span> <span className="text-[9px] text-text-muted">({totalCustCount ? Math.round(r.value / totalCustCount * 100) : 0}%)</span></div>
                </div>
              ))}
              {rankDistribution.length === 0 && <p className="text-xs text-text-muted">Không có dữ liệu</p>}
            </div>
          </div>
        </div>

        {/* Lifetime Stats */}
        <div className="card flex items-center justify-center">
          <div className="text-center text-text-muted py-8">
            <p className="font-semibold mb-2 text-text-main">Hành vi khách hàng chưa khả dụng</p>
            <p className="text-xs max-w-sm mx-auto">Mô-đun phân tích Retention Cohorts &amp; LTV đang được triển khai qua Supabase RPCs cho bản phát hành tiếp theo.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
