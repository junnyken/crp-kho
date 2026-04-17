import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Plus, Users, Menu, X,
  Package, Warehouse, Truck, BarChart3, Settings, Download,
  CreditCard, TrendingUp, PieChart, PackageOpen, LogOut, Store,
  CalendarDays, Search, Clock,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

const drawerItems = [
  { label: 'Tổng quan',    path: '/dashboard',           icon: BarChart3 },
  { label: 'Hoá đơn',      path: '/orders',              icon: ShoppingCart },
  { label: 'Công nợ',       path: '/debts',              icon: CreditCard },
  { label: 'Kho hàng',     path: '/inventory',           icon: Warehouse },
  { label: 'Cần nhập',     path: '/inventory/reorder',   icon: PackageOpen },
  { label: 'Khách hàng',   path: '/customers',           icon: Users },
  { label: 'Nhà cung cấp', path: '/suppliers',           icon: Truck },
  { label: 'Thống kê',     path: '/analytics',           icon: PieChart },
  { label: 'Cài đặt',      path: '/settings',            icon: Settings },
];

export default function BottomNav() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  return (
    <>
      {/* Drawer Overlay */}
      {drawerOpen && (
        <div className="fixed inset-0 bg-black/30 z-[90] lg:hidden animate-fade-in" onClick={() => setDrawerOpen(false)} />
      )}

      {/* Slide-up Drawer */}
      <div className={`fixed bottom-0 left-0 right-0 z-[100] lg:hidden transition-transform duration-300 ease-out ${drawerOpen ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="bg-white border-t border-border-muted rounded-t-2xl max-h-[70vh] overflow-y-auto shadow-2xl">
          {/* Drawer Handle */}
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-10 h-1 bg-gray-300 rounded-full" />
          </div>

          {/* Drawer Header */}
          <div className="flex items-center justify-between px-5 pb-3 border-b border-border-muted">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #166534, #22C55E)' }}>
                <Store size={14} className="text-white" />
              </div>
              <span className="text-green-700 font-bold text-base">TapHoa Pro</span>
            </div>
            <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer">
              <X size={18} className="text-text-muted" />
            </button>
          </div>

          {/* Drawer Items */}
          <div className="grid grid-cols-3 gap-1 p-4">
            {drawerItems.map(({ label, path, icon: Icon }) => (
              <button
                key={path}
                onClick={() => { setDrawerOpen(false); navigate(path); }}
                className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl hover:bg-orange-50 transition-colors cursor-pointer active:scale-95"
              >
                <Icon size={24} className="text-text-muted" />
                <span className="text-xs font-semibold text-text-muted text-center leading-tight">{label}</span>
              </button>
            ))}
          </div>

          {/* Logout */}
          <div className="border-t border-border-muted px-4 py-3">
            <button onClick={() => { setDrawerOpen(false); logout(); }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-50 text-danger text-xs font-semibold hover:bg-red-100 transition-colors cursor-pointer active:scale-95">
              <LogOut size={14} /> Đăng xuất
            </button>
          </div>
        </div>
      </div>

      {/* ══════ Bottom Tab Bar ══════ */}
      <nav className="fixed bottom-0 left-0 right-0 z-[80] lg:hidden bg-white/95 backdrop-blur-xl border-t border-border-muted safe-area-bottom shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-around h-[68px] px-1">
          {/* Tab 1: Hàng hoá — TRANG CHÍNH */}
          <NavLink to="/products" className="flex-1">
            {({ isActive }) => (
              <div className="flex flex-col items-center gap-0.5 py-1">
                <Package size={26} className={isActive ? 'text-primary' : 'text-gray-400'} />
                <span className={`text-xs font-bold ${isActive ? 'text-primary' : 'text-gray-400'}`}>Hàng hoá</span>
                {isActive && <div className="w-1 h-1 bg-primary rounded-full" />}
              </div>
            )}
          </NavLink>

          {/* Tab 2: Hạn sử dụng */}
          <NavLink to="/inventory/expiry" className="flex-1">
            {({ isActive }) => (
              <div className="flex flex-col items-center gap-0.5 py-1">
                <CalendarDays size={26} className={isActive ? 'text-primary' : 'text-gray-400'} />
                <span className={`text-xs font-bold ${isActive ? 'text-primary' : 'text-gray-400'}`}>Hạn SD</span>
                {isActive && <div className="w-1 h-1 bg-primary rounded-full" />}
              </div>
            )}
          </NavLink>

          {/* Tab 3: Thêm hàng (Primary CTA) */}
          <button onClick={() => navigate('/products')} className="flex-1 flex justify-center cursor-pointer">
            <div className="flex flex-col items-center gap-0.5 -mt-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                style={{ background: 'linear-gradient(135deg, #F97316, #EA580C)', boxShadow: '0 4px 14px rgba(249,115,22,0.4)' }}
              >
                <Plus size={28} className="text-white" strokeWidth={2.5} />
              </div>
              <span className="text-[10px] font-bold text-primary mt-0.5">Thêm hàng</span>
            </div>
          </button>

          {/* Tab 4: Bán hàng / POS */}
          <NavLink to="/pos" className="flex-1">
            {({ isActive }) => (
              <div className="flex flex-col items-center gap-0.5 py-1">
                <ShoppingCart size={26} className={isActive ? 'text-primary' : 'text-gray-400'} />
                <span className={`text-xs font-bold ${isActive ? 'text-primary' : 'text-gray-400'}`}>Bán hàng</span>
                {isActive && <div className="w-1 h-1 bg-primary rounded-full" />}
              </div>
            )}
          </NavLink>

          {/* Tab 5: More (Drawer) */}
          <button onClick={() => setDrawerOpen(!drawerOpen)} className="flex-1 cursor-pointer">
            <div className="flex flex-col items-center gap-0.5 py-1">
              <Menu size={26} className={drawerOpen ? 'text-primary' : 'text-gray-400'} />
              <span className={`text-xs font-bold ${drawerOpen ? 'text-primary' : 'text-gray-400'}`}>Thêm</span>
              {drawerOpen && <div className="w-1 h-1 bg-primary rounded-full" />}
            </div>
          </button>
        </div>
      </nav>
    </>
  );
}
