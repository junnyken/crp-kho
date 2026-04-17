import { useNavigate } from 'react-router-dom';
import { AlertOctagon, CheckCircle, ExternalLink, Package, Crown, CreditCard, ShoppingCart, Cake, TrendingDown } from 'lucide-react';
import { useNotificationStore } from '../../store/notificationStore';

const TYPE_ICONS: Record<string, { icon: typeof Package; color: string }> = {
  low_stock:    { icon: Package,     color: 'text-amber-400' },
  vip_inactive: { icon: Crown,       color: 'text-yellow-400' },
  debt_overdue: { icon: CreditCard,  color: 'text-red-400' },
  new_order:    { icon: ShoppingCart, color: 'text-primary' },
  birthday:     { icon: Cake,        color: 'text-pink-400' },
  price_margin: { icon: TrendingDown,color: 'text-red-400' },
};

export default function AlertWidget() {
  const navigate = useNavigate();
  const { notifications } = useNotificationStore();

  const criticals = notifications.filter(n => !n.is_read && (n.severity === 'critical' || n.severity === 'warning'));

  if (criticals.length === 0) {
    return (
      <div className="p-4 bg-green-900/10 border border-green-500/20 rounded-xl">
        <div className="flex items-center gap-2">
          <CheckCircle size={16} className="text-green-400" />
          <span className="text-sm font-semibold text-green-400">Mọi thứ đang hoạt động tốt</span>
        </div>
        <p className="text-xs text-text-muted mt-1 ml-6">Không có cảnh báo nào cần xử lý</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-red-900/10 border border-red-500/20 rounded-xl">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <AlertOctagon size={16} className="text-red-400" />
          <span className="text-sm font-semibold text-red-400">Cần xử lý ngay ({criticals.length})</span>
        </div>
      </div>
      <div className="space-y-2">
        {criticals.slice(0, 5).map(n => {
          const typeInfo = TYPE_ICONS[n.type] || TYPE_ICONS.new_order;
          const Icon = typeInfo.icon;
          return (
            <div key={n.id} onClick={() => n.action_url && navigate(n.action_url)}
              className="flex items-center gap-2.5 p-2 rounded-lg bg-bg-app/50 hover:bg-bg-app transition-colors cursor-pointer">
              <Icon size={13} className={typeInfo.color} />
              <span className="text-xs text-text-main flex-1 truncate">{n.title}</span>
              {n.action_label && <span className="text-[9px] text-primary font-semibold flex items-center gap-0.5 shrink-0"><ExternalLink size={8} /> {n.action_label}</span>}
            </div>
          );
        })}
      </div>
      {criticals.length > 5 && (
        <button onClick={() => navigate('/notifications')} className="mt-2 text-[10px] text-red-400 font-semibold hover:underline cursor-pointer">Xem tất cả thông báo →</button>
      )}
    </div>
  );
}
