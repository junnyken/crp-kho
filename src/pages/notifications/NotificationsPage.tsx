import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck, Settings, Package, Crown, CreditCard, ShoppingCart, Cake, TrendingDown, Check, X, AlertTriangle, AlertOctagon, Info, ExternalLink } from 'lucide-react';
import StatsCard from '../../components/ui/StatsCard';
import { useNotificationStore } from '../../store/notificationStore';
import { relativeTime } from '../../utils/format';
import type { Notification } from '../../types';

const TYPE_ICONS: Record<string, { icon: typeof Package; color: string; label: string }> = {
  low_stock:    { icon: Package,      color: 'text-amber-400',  label: 'Tồn kho thấp' },
  vip_inactive: { icon: Crown,        color: 'text-yellow-400', label: 'Khách VIP' },
  debt_overdue: { icon: CreditCard,   color: 'text-red-400',    label: 'Công nợ' },
  new_order:    { icon: ShoppingCart,  color: 'text-primary',    label: 'Đơn hàng' },
  birthday:     { icon: Cake,         color: 'text-pink-400',   label: 'Sinh nhật' },
  price_margin: { icon: TrendingDown, color: 'text-red-400',    label: 'Margin' },
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'border-l-red-500 bg-red-900/[.07]',
  warning:  'border-l-amber-500 bg-amber-900/[.05]',
  info:     'border-l-blue-500 bg-blue-900/[.04]',
  success:  'border-l-green-500 bg-green-900/[.04]',
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllRead, dismiss } = useNotificationStore();
  const [typeFilter, setTypeFilter] = useState<string[]>([]);
  const [severityFilter, setSeverityFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    let list = [...notifications];
    if (typeFilter.length > 0) list = list.filter(n => typeFilter.includes(n.type));
    if (severityFilter.length > 0) list = list.filter(n => severityFilter.includes(n.severity));
    if (statusFilter === 'unread') list = list.filter(n => !n.is_read);
    if (statusFilter === 'read') list = list.filter(n => n.is_read);
    return list;
  }, [notifications, typeFilter, severityFilter, statusFilter]);

  const summary = useMemo(() => ({
    critical: notifications.filter(n => n.severity === 'critical' && !n.is_read).length,
    warning: notifications.filter(n => n.severity === 'warning' && !n.is_read).length,
    stock_today: notifications.filter(n => n.type === 'low_stock' && !n.is_read).length,
    vip_need: notifications.filter(n => n.type === 'vip_inactive' && !n.is_read).length,
  }), [notifications]);

  function toggleType(type: string) {
    setTypeFilter(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  }
  function toggleSeverity(sev: string) {
    setSeverityFilter(prev => prev.includes(sev) ? prev.filter(s => s !== sev) : [...prev, sev]);
  }
  function toggleSelect(id: string) {
    setSelectedIds(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  }
  function bulkMarkRead() { selectedIds.forEach(id => markAsRead(id)); setSelectedIds(new Set()); }
  function bulkDismiss() { selectedIds.forEach(id => dismiss(id)); setSelectedIds(new Set()); }

  function handleClick(n: Notification) {
    if (!n.is_read) markAsRead(n.id);
    if (n.action_url) navigate(n.action_url);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold text-text-main">Trung tâm thông báo</h1>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && <button onClick={markAllRead} className="flex items-center gap-1 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-primary cursor-pointer"><CheckCheck size={12} /> Đã đọc tất cả</button>}
          <button onClick={() => navigate('/settings/alerts')} className="flex items-center gap-1 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-primary cursor-pointer"><Settings size={12} /> Cài đặt cảnh báo</button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatsCard icon={AlertOctagon} title="Cần xử lý ngay" value={summary.critical} iconColor="text-danger" />
        <StatsCard icon={AlertTriangle} title="Cần chú ý" value={summary.warning} iconColor="text-warning" />
        <StatsCard icon={Package} title="Cảnh báo kho" value={summary.stock_today} iconColor="text-amber-400" />
        <StatsCard icon={Crown} title="Khách VIP cần liên hệ" value={summary.vip_need} iconColor="text-yellow-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Sidebar Filters */}
        <div className="space-y-4">
          <div className="card">
            <h4 className="text-xs font-bold text-text-main mb-2">Loại thông báo</h4>
            <div className="space-y-1.5">
              {Object.entries(TYPE_ICONS).map(([key, { icon: Icon, color, label }]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer group">
                  <input type="checkbox" checked={typeFilter.includes(key)} onChange={() => toggleType(key)} className="rounded border-border-muted accent-primary" />
                  <Icon size={11} className={color} />
                  <span className="text-xs text-text-muted group-hover:text-text-main">{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="card">
            <h4 className="text-xs font-bold text-text-main mb-2">Mức độ</h4>
            <div className="space-y-1.5">
              {[['critical', '🔴 Nghiêm trọng'], ['warning', '🟡 Cảnh báo'], ['info', '🔵 Thông tin']].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer group">
                  <input type="checkbox" checked={severityFilter.includes(key)} onChange={() => toggleSeverity(key)} className="rounded border-border-muted accent-primary" />
                  <span className="text-xs text-text-muted group-hover:text-text-main">{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="card">
            <h4 className="text-xs font-bold text-text-main mb-2">Trạng thái</h4>
            <div className="space-y-1.5">
              {[['all', 'Tất cả'], ['unread', 'Chưa đọc'], ['read', 'Đã đọc']].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer group">
                  <input type="radio" name="status" checked={statusFilter === key} onChange={() => setStatusFilter(key)} className="accent-primary" />
                  <span className="text-xs text-text-muted group-hover:text-text-main">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Main List */}
        <div className="lg:col-span-3">
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2 mb-3 p-2 bg-primary/10 border border-primary/20 rounded-xl">
              <span className="text-xs text-primary font-semibold">Đã chọn {selectedIds.size}</span>
              <button onClick={bulkMarkRead} className="px-2 py-1 text-[10px] font-semibold bg-primary/20 text-primary rounded-md cursor-pointer">Đánh dấu đã đọc</button>
              <button onClick={bulkDismiss} className="px-2 py-1 text-[10px] font-semibold bg-danger/20 text-danger rounded-md cursor-pointer">Xoá</button>
            </div>
          )}

          <div className="card !p-0 overflow-hidden">
            {filtered.length === 0 ? (
              <div className="text-center py-16"><p className="text-3xl mb-2">🔔</p><p className="text-sm text-text-muted font-semibold">Không có thông báo</p><p className="text-xs text-text-muted/60 mt-0.5">Mọi thứ đang hoạt động tốt 🎉</p></div>
            ) : (
              filtered.map(n => {
                const typeInfo = TYPE_ICONS[n.type] || TYPE_ICONS.new_order;
                const Icon = typeInfo.icon;
                return (
                  <div key={n.id} className={`relative group flex items-start gap-3 px-4 py-3.5 border-l-[3px] border-b border-b-border-muted/20 cursor-pointer transition-colors hover:bg-bg-app/40 ${SEVERITY_STYLES[n.severity] || ''}`} onClick={() => handleClick(n)}>
                    <input type="checkbox" checked={selectedIds.has(n.id)} onChange={() => toggleSelect(n.id)} onClick={e => e.stopPropagation()} className="mt-1 rounded border-border-muted accent-primary shrink-0 cursor-pointer" />
                    {!n.is_read && <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />}
                    <div className={`w-8 h-8 rounded-lg bg-bg-app border border-border-muted flex items-center justify-center shrink-0 ${n.is_read ? 'opacity-50' : ''}`}><Icon size={14} className={typeInfo.color} /></div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${n.is_read ? 'text-text-muted' : 'text-text-main font-semibold'}`}>{n.title}</p>
                      {n.message && <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{n.message}</p>}
                      <div className="flex items-center gap-3 mt-1.5">
                        {n.action_label && <span className="text-[10px] text-primary font-semibold flex items-center gap-0.5"><ExternalLink size={9} /> {n.action_label}</span>}
                        <span className="text-[10px] text-text-muted/50">{relativeTime(n.created_at)}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-bold border ${n.severity === 'critical' ? 'bg-red-900/30 text-red-400 border-red-500/30' : n.severity === 'warning' ? 'bg-amber-900/30 text-amber-400 border-amber-500/30' : 'bg-blue-900/30 text-blue-400 border-blue-500/30'}`}>{typeInfo.label}</span>
                      </div>
                    </div>
                    <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                      {!n.is_read && <button onClick={(e) => { e.stopPropagation(); markAsRead(n.id); }} className="p-1.5 rounded-md hover:bg-bg-app cursor-pointer" title="Đã đọc"><Check size={11} className="text-text-muted" /></button>}
                      <button onClick={(e) => { e.stopPropagation(); dismiss(n.id); }} className="p-1.5 rounded-md hover:bg-danger/10 cursor-pointer" title="Bỏ qua"><X size={11} className="text-text-muted" /></button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
