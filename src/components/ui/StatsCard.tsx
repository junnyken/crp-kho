import type { LucideIcon } from 'lucide-react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  delta?: string;
  deltaType?: 'up' | 'down' | 'neutral';
  icon: LucideIcon;
  iconColor?: string;
  loading?: boolean;
}

export default function StatsCard({ title, value, delta, deltaType, icon: Icon, iconColor = 'text-primary', loading }: StatsCardProps) {
  if (loading) {
    return (
      <div className="card">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl skeleton" />
          <div className="flex-1 space-y-2 pt-0.5">
            <div className="h-3 skeleton w-20" />
            <div className="h-7 skeleton w-28" />
          </div>
        </div>
      </div>
    );
  }

  // Determine gradient background for icon based on color
  const iconBgMap: Record<string, string> = {
    'text-primary': 'bg-orange-50',
    'text-success': 'bg-green-50',
    'text-danger': 'bg-red-50',
    'text-warning': 'bg-amber-50',
    'text-info': 'bg-blue-50',
  };
  const iconBg = iconBgMap[iconColor] || 'bg-orange-50';

  return (
    <div className="card animate-fade-in hover:border-primary/30 transition-all duration-200">
      <div className="flex items-start gap-4">
        <div className={`p-2.5 rounded-xl ${iconBg} ${iconColor}`}>
          <Icon size={20} strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base text-text-muted font-semibold">{title}</p>
          <p className="text-3xl font-bold text-text-main mt-0.5 truncate">{value}</p>
          {delta && (
            <div className={`flex items-center gap-1 mt-1 text-sm font-semibold ${
              deltaType === 'up' ? 'text-success' : deltaType === 'down' ? 'text-danger' : 'text-text-muted'
            }`}>
              {deltaType === 'up' && <TrendingUp size={12} />}
              {deltaType === 'down' && <TrendingDown size={12} />}
              {delta}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
