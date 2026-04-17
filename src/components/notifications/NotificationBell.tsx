import { useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing, Check, X, Package, Crown, CreditCard, ShoppingCart, Cake, TrendingDown, CheckCheck, ExternalLink } from 'lucide-react';
import { useNotificationStore } from '../../store/notificationStore';
import { relativeTime } from '../../utils/format';
import type { Notification } from '../../types';

const TYPE_ICONS: Record<string, { icon: typeof Bell; color: string }> = {
  low_stock:    { icon: Package,      color: 'text-amber-400' },
  vip_inactive: { icon: Crown,        color: 'text-yellow-400' },
  debt_overdue: { icon: CreditCard,   color: 'text-red-400' },
  new_order:    { icon: ShoppingCart,  color: 'text-primary' },
  birthday:     { icon: Cake,         color: 'text-pink-400' },
  price_margin: { icon: TrendingDown, color: 'text-red-400' },
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'border-l-red-500 bg-red-900/[.07]',
  warning:  'border-l-amber-500 bg-amber-900/[.05]',
  info:     'border-l-blue-500 bg-blue-900/[.04]',
  success:  'border-l-green-500 bg-green-900/[.04]',
};

const FILTER_TABS = [
  { key: 'all',      label: 'Tất cả' },
  { key: 'critical', label: '⚠ Quan trọng' },
  { key: 'product',  label: '📦 Kho' },
  { key: 'customer', label: '👥 Khách' },
  { key: 'order',    label: '🛒 Đơn hàng' },
];

export default function NotificationBell() {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, panelOpen, filterType, togglePanel, markAsRead, markAllRead, dismiss, setFilterType } = useNotificationStore();

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        if (panelOpen) togglePanel();
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [panelOpen, togglePanel]);

  const filtered = notifications.filter(n => {
    if (filterType === 'all') return true;
    if (filterType === 'critical') return n.severity === 'critical' || n.severity === 'warning';
    return n.ref_type === filterType;
  });

  function handleClick(n: Notification) {
    if (!n.is_read) markAsRead(n.id);
    if (n.action_url) navigate(n.action_url);
    togglePanel();
  }

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Icon */}
      <button onClick={togglePanel} className="relative p-2 rounded-lg text-text-muted hover:bg-border-muted transition-colors cursor-pointer">
        {unreadCount > 0 ? <BellRing size={18} className={unreadCount > 0 ? 'animate-[bell-shake_0.5s_ease-in-out]' : ''} /> : <Bell size={18} />}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-danger text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1 animate-[bounce-in_0.3s_ease]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Panel Dropdown */}
      {panelOpen && (
        <div className="absolute right-0 top-[calc(100%+8px)] w-[420px] max-h-[600px] bg-bg-card border border-border-muted rounded-xl shadow-2xl z-50 flex flex-col overflow-hidden animate-fade-in max-[480px]:fixed max-[480px]:inset-x-0 max-[480px]:top-14 max-[480px]:w-full max-[480px]:rounded-none max-[480px]:max-h-[calc(100vh-56px)]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border-muted/50">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-text-main">Thông báo</span>
              {unreadCount > 0 && <span className="px-1.5 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-bold">{unreadCount}</span>}
            </div>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="flex items-center gap-1 text-[10px] text-text-muted hover:text-primary transition-colors cursor-pointer"><CheckCheck size={11} /> Đã đọc tất cả</button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-border-muted/30 overflow-x-auto">
            {FILTER_TABS.map(tab => (
              <button key={tab.key} onClick={() => setFilterType(tab.key)}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${filterType === tab.key ? 'bg-primary/15 text-primary' : 'text-text-muted hover:text-text-main'}`}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="text-center py-12 px-4">
                <p className="text-3xl mb-2">🔔</p>
                <p className="text-sm text-text-muted font-semibold">Không có thông báo mới</p>
                <p className="text-xs text-text-muted/60 mt-0.5">Mọi thứ đang hoạt động tốt 🎉</p>
              </div>
            ) : (
              filtered.map(n => {
                const typeInfo = TYPE_ICONS[n.type] || TYPE_ICONS.new_order;
                const Icon = typeInfo.icon;
                return (
                  <div key={n.id} onClick={() => handleClick(n)}
                    className={`relative group px-4 py-3 border-l-[3px] border-b border-b-border-muted/20 cursor-pointer transition-colors hover:bg-bg-app/40 ${SEVERITY_STYLES[n.severity] || ''} ${!n.is_read ? 'border-l-primary' : ''}`}>
                    <div className="flex items-start gap-2.5">
                      {/* Unread dot */}
                      {!n.is_read && <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />}
                      {/* Icon */}
                      <div className={`w-7 h-7 rounded-lg bg-bg-app flex items-center justify-center shrink-0 ${n.is_read ? 'opacity-50' : ''}`}>
                        <Icon size={13} className={typeInfo.color} />
                      </div>
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs leading-snug ${n.is_read ? 'text-text-muted' : 'text-text-main font-semibold'}`}>{n.title}</p>
                        {n.message && <p className="text-[10px] text-text-muted mt-0.5 line-clamp-2">{n.message}</p>}
                        <div className="flex items-center gap-2 mt-1">
                          {n.action_label && <span className="text-[9px] text-primary font-semibold flex items-center gap-0.5"><ExternalLink size={8} /> {n.action_label}</span>}
                          <span className="text-[9px] text-text-muted/50">{relativeTime(n.created_at)}</span>
                        </div>
                      </div>
                      {/* Hover actions */}
                      <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                        {!n.is_read && <button onClick={(e) => { e.stopPropagation(); markAsRead(n.id); }} className="p-1 rounded-md hover:bg-bg-app cursor-pointer" title="Đã đọc"><Check size={10} className="text-text-muted" /></button>}
                        <button onClick={(e) => { e.stopPropagation(); dismiss(n.id); }} className="p-1 rounded-md hover:bg-danger/10 cursor-pointer" title="Bỏ qua"><X size={10} className="text-text-muted" /></button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-border-muted/50 px-4 py-2.5">
            <button onClick={() => { navigate('/notifications'); togglePanel(); }} className="w-full text-center text-[11px] text-primary font-semibold hover:underline cursor-pointer">Xem tất cả thông báo →</button>
          </div>
        </div>
      )}
    </div>
  );
}
