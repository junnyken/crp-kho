import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Users, Package, Warehouse,
  Truck, BarChart3, Settings, ChevronLeft, ChevronRight, LogOut, Zap, Download, CreditCard, TrendingUp, PieChart, PackageOpen, BookOpen, CalendarDays, Clock,
  Store,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

const navItems = [
  { label: 'Hàng hoá',     path: '/products',   icon: Package,         roles: ['ADMIN', 'SALES'] },
  { label: 'Hạn sử dụng',   path: '/inventory/expiry', icon: CalendarDays, roles: ['ADMIN', 'SALES'] },
  { label: 'Tổng quan',    path: '/dashboard',  icon: BarChart3,       roles: ['ADMIN', 'SALES'] },
  { label: 'Bán hàng (POS)', path: '/pos',        icon: LayoutDashboard, roles: ['ADMIN', 'SALES'] },
  { label: 'Hoá đơn',      path: '/orders',     icon: ShoppingCart,    roles: ['ADMIN', 'SALES'] },
  { label: 'Khách hàng',   path: '/customers',  icon: Users,           roles: ['ADMIN', 'SALES'] },
  { label: 'Công nợ',       path: '/debts',      icon: CreditCard,      roles: ['ADMIN', 'SALES'] },
  { label: 'Kho hàng',     path: '/inventory',  icon: Warehouse,       roles: ['ADMIN', 'SALES'] },
  { label: 'Cần nhập thêm', path: '/inventory/reorder', icon: PackageOpen, roles: ['ADMIN'] },
  { label: 'Nhà cung cấp', path: '/suppliers',  icon: Truck,           roles: ['ADMIN'] },
  { label: 'Theo ca',      path: '/reports/shifts', icon: Clock,           roles: ['ADMIN'] },
  { label: 'Thống kê',     path: '/analytics',  icon: PieChart,        roles: ['ADMIN'] },
  { label: 'Lợi nhuận',    path: '/reports/profit', icon: TrendingUp,  roles: ['ADMIN'] },
  { label: 'Cài đặt',      path: '/settings',   icon: Settings,        roles: ['ADMIN'] },
];

interface SidebarProps { collapsed: boolean; onToggle: () => void; }

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user, logout } = useAuthStore();

  return (
    <aside className={`fixed top-0 left-0 h-full z-50 flex flex-col transition-all duration-300 ${collapsed ? 'w-[72px]' : 'w-[260px]'}`}
      style={{ background: 'linear-gradient(180deg, #166534 0%, #14532D 100%)' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 h-16 px-4 border-b border-white/10">
        <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
          <Store size={18} className="text-white" />
        </div>
        {!collapsed && <span className="text-white font-bold text-xl tracking-tight">TapHoa Pro</span>}
        <button onClick={onToggle} className={`p-1.5 rounded-lg text-white/60 hover:bg-white/10 transition-colors cursor-pointer ${collapsed ? '' : 'ml-auto'}`}>
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {navItems
          .filter(item => !user || item.roles.includes(user.role))
          .map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 rounded-xl text-base font-semibold transition-all duration-200 group relative
                ${isActive
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-white rounded-r-full" />}
                  <Icon size={20} strokeWidth={2} className="shrink-0" />
                  {!collapsed && <span>{label}</span>}
                </>
              )}
            </NavLink>
          ))}
      </nav>

      {/* User */}
      <div className="border-t border-white/10 p-3">
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-white">{user?.full_name.charAt(0)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-semibold text-white truncate">{user?.full_name}</p>
              <p className="text-xs text-white/50">{user?.role}</p>
            </div>
            <button onClick={logout} className="p-1.5 rounded-lg text-white/50 hover:text-red-300 hover:bg-white/10 transition-colors cursor-pointer">
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <button onClick={logout} className="w-full p-2 rounded-lg text-white/50 hover:text-red-300 hover:bg-white/10 transition-colors flex justify-center cursor-pointer">
            <LogOut size={18} />
          </button>
        )}
      </div>
    </aside>
  );
}
