import { useLocation } from 'react-router-dom';
import NotificationBell from '../notifications/NotificationBell';
import { Store } from 'lucide-react';

const pageTitles: Record<string, string> = {
  '/pos':        'Bán hàng',
  '/dashboard':  'Tổng quan',
  '/orders':     'Hoá đơn',
  '/customers':  'Khách hàng',
  '/products':   'Hàng hoá',
  '/inventory':  'Kho hàng',
  '/inventory/expiry': 'Hạn sử dụng',
  '/suppliers':  'Nhà cung cấp',
  '/analytics':  'Thống kê',
  '/reports/shifts': 'Báo cáo Ca',
  '/settings':   'Cài đặt',
  '/notifications': 'Thông báo',
};

export default function Navbar() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'TapHoa Pro';

  return (
    <header className="h-14 bg-white border-b border-border-muted flex items-center px-4 sm:px-5 gap-4 sticky top-0 z-30 shadow-sm">
      {/* Mobile logo (visible only on mobile since sidebar is hidden) */}
      <div className="lg:hidden flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #166534, #22C55E)' }}>
          <Store size={14} className="text-white" />
        </div>
      </div>

      <h1 className="text-lg sm:text-xl font-bold text-text-main">{title}</h1>
      <div className="flex-1" />

      {/* Notifications */}
      <NotificationBell />
    </header>
  );
}
