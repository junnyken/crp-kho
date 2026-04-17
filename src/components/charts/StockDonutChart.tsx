import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { formatCompact } from '../../utils/format';
import type { InventoryStats } from '../../hooks/useDashboard';

interface Props {
  stats: InventoryStats;
  loading?: boolean;
}

export default function StockDonutChart({ stats, loading }: Props) {
  if (loading) {
    return (
      <div className="card h-full flex flex-col items-center justify-center">
        <div className="w-[140px] h-[140px] rounded-full skeleton mb-4" />
        <div className="h-3 skeleton w-24 mb-2" />
        <div className="h-5 skeleton w-32" />
      </div>
    );
  }

  const { categoryBreakdown, totalValue } = stats;

  return (
    <div className="card h-full flex flex-col">
      <h3 className="text-sm font-semibold text-text-main mb-3">Giá trị kho theo danh mục</h3>

      <div className="flex-1 flex items-center justify-center relative">
        <ResponsiveContainer width={180} height={180}>
          <PieChart>
            <Pie
              data={categoryBreakdown}
              cx="50%" cy="50%"
              innerRadius={55} outerRadius={80}
              paddingAngle={4}
              dataKey="value"
              stroke="none"
            >
              {categoryBreakdown.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-[10px] text-text-muted font-medium">Giá trị kho</p>
          <p className="text-lg font-bold text-text-main">{formatCompact(totalValue)}</p>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 space-y-2 pt-3 border-t border-border-muted/50">
        {categoryBreakdown.map((cat, i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ background: cat.color }} />
              <span className="text-xs text-text-muted">{cat.name}</span>
            </div>
            <span className="text-xs font-semibold text-text-main">{formatCompact(cat.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
