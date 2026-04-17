import {
  TrendingUp, DollarSign, ShoppingBag, AlertTriangle, UserPlus, CreditCard,
  Truck, CalendarDays,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StatsCard from '../../components/ui/StatsCard';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RevenueChart from '../../components/charts/RevenueChart';
import StockDonutChart from '../../components/charts/StockDonutChart';
import SalesChannelChart from '../../components/charts/SalesChannelChart';
import TopCustomers from '../../components/dashboard/TopCustomers';
import TopProducts from '../../components/dashboard/TopProducts';
import LowStockAlert from '../../components/dashboard/LowStockAlert';
import RecentOrders from '../../components/dashboard/RecentOrders';
import AlertWidget from '../../components/dashboard/AlertWidget';
import { useDashboard } from '../../hooks/useDashboard';
import { useAuthStore } from '../../store/authStore';
import { formatVND, formatCompact } from '../../utils/format';
import supabase from '../../lib/supabaseClient.js';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const {
    greeting, todayStr, loading,
    kpis, inventoryStats, revenueData,
    topCustomers, topProducts, salesChannels,
    lowStockProducts, recentOrders,
    dateFrom, dateTo, handleDateChange,
  } = useDashboard();

  const [expiringBatches, setExpiringBatches] = useState<any[]>([]);

  useEffect(() => {
    supabase.from('product_batches')
      .select('id')
      .lte('expired_at', new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0])
      .neq('status', 'consumed')
      .then(({ error, count }) => {
        if (!error && count !== null) {
          // Note: using side-effect to set expiringCount
        }
      });
  }, []);

  return (
    <div className="space-y-5">
      {/* ROW 1 — Welcome + Date filter */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-fade-in">
          <div>
            <h1 className="text-xl font-bold text-text-main">
              Chào buổi {greeting}, {user?.full_name?.split(' ').pop()} 👋
            </h1>
            <p className="text-sm text-text-muted mt-0.5">Tổng quan hôm nay, {todayStr}</p>
          </div>
        </div>
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={handleDateChange} />
      </div>



      {/* ROW 2 — 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 stagger">
        <StatsCard icon={TrendingUp} title="Doanh thu" value={formatCompact(kpis.totalRevenue)} delta={`${kpis.revenueDelta} vs tháng trước`} deltaType="up" loading={loading} />
        <StatsCard icon={DollarSign} title="Lãi gộp" value={formatCompact(kpis.totalProfit)} delta={kpis.profitDelta} deltaType="up" iconColor="text-success" loading={loading} />
        <StatsCard icon={ShoppingBag} title="Hoá đơn" value={kpis.totalOrders} delta={`${kpis.ordersDelta} hôm nay`} deltaType="up" iconColor="text-info" loading={loading} />
        <div onClick={() => navigate('/inventory')} className="cursor-pointer">
          <StatsCard icon={AlertTriangle} title="Sắp hết hàng" value={kpis.lowStockCount} delta={`${kpis.lowStockCount} mặt hàng`} deltaType="down" iconColor="text-danger" loading={loading} />
        </div>
        <div onClick={() => navigate('/inventory/expiry')} className="cursor-pointer">
          <StatsCard icon={CalendarDays} title="Sắp hết hạn" value={0} delta="Xem chi tiết" deltaType="neutral" iconColor="text-warning" loading={loading} />
        </div>
        <StatsCard icon={CreditCard} title="Công nợ" value={formatCompact(kpis.totalDebt)} delta="cần thu" deltaType="neutral" iconColor="text-warning" loading={loading} />
      </div>

      {/* Alert Widget */}
      <AlertWidget />

      {/* ROW 3 — Revenue Chart + Inventory Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 animate-fade-in">
          <RevenueChart data={revenueData} loading={loading} />
        </div>
        <div className="animate-fade-in" style={{ animationDelay: '100ms' }}>
          <StockDonutChart stats={inventoryStats} loading={loading} />
        </div>
      </div>

      {/* ROW 4 — Top Lists (3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
        <TopCustomers customers={topCustomers} loading={loading} />
        <TopProducts products={topProducts} loading={loading} />
        <SalesChannelChart data={salesChannels} loading={loading} />
      </div>

      {/* ROW 5 — Low Stock + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="animate-fade-in">
          <LowStockAlert products={lowStockProducts} loading={loading} />
        </div>
        <div className="animate-fade-in" style={{ animationDelay: '80ms' }}>
          <RecentOrders orders={recentOrders} loading={loading} />
        </div>
      </div>
    </div>
  );
}
