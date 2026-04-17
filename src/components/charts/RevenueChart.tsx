import {
  ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { formatVND, formatCompact } from '../../utils/format';

type TimeRange = '1d' | '7d' | '30d' | '90d' | '365d';

interface Props {
  data: any[];
  loading?: boolean;
  timeRange?: TimeRange;
  onTimeRangeChange?: (t: TimeRange) => void;
}

const ranges: { value: TimeRange; label: string }[] = [
  { value: '7d', label: '7N' },
  { value: '30d', label: '30N' },
  { value: '90d', label: '3T' },
  { value: '365d', label: '1N' },
];

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-card border border-border-muted rounded-xl px-4 py-3 shadow-xl min-w-[180px]">
      <p className="text-xs text-text-muted mb-2 font-medium">{label}</p>
      <div className="space-y-1">
        <div className="flex justify-between gap-4">
          <span className="text-xs text-text-muted flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-primary" />Doanh thu</span>
          <span className="text-xs font-bold text-text-main">{formatVND(payload[0]?.value || 0)}</span>
        </div>
        {payload[1] && (
          <div className="flex justify-between gap-4">
            <span className="text-xs text-text-muted flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-success" />Lợi nhuận</span>
            <span className="text-xs font-bold text-success">{formatVND(payload[1]?.value || 0)}</span>
          </div>
        )}
        {payload[2] && (
          <div className="flex justify-between gap-4">
            <span className="text-xs text-text-muted">Đơn hàng</span>
            <span className="text-xs font-bold text-info">{payload[2]?.value}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="h-[280px] flex items-end gap-1.5 px-8 pb-10 pt-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="flex-1 skeleton rounded-t-md" style={{ height: `${25 + Math.random() * 55}%` }} />
      ))}
    </div>
  );
}

export default function RevenueChart({ data, loading, timeRange, onTimeRangeChange }: Props) {
  return (
    <div className="card h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-text-main">Doanh thu & Lợi nhuận</h3>
        {timeRange && onTimeRangeChange && (
          <div className="flex items-center bg-bg-app rounded-lg p-0.5 border border-border-muted">
            {ranges.map(r => (
              <button
                key={r.value}
                onClick={() => onTimeRangeChange(r.value)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                  timeRange === r.value ? 'bg-primary text-black' : 'text-text-muted hover:text-text-main'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? <ChartSkeleton /> : (
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={data} barCategoryGap="18%">
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C8E600" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#C8E600" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2D333B" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: '#768390', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatCompact} tick={{ fill: '#768390', fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#C8E60008' }} />
            <Bar dataKey="revenue" fill="url(#revGrad)" radius={[5, 5, 0, 0]} maxBarSize={28} />
            <Line dataKey="profit" type="monotone" stroke="#22C55E" strokeWidth={2.5} dot={false} strokeLinecap="round" />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
