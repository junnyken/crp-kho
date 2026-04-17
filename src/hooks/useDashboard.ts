import { useState, useEffect, useCallback } from 'react';
import { getDashboardKPIs, getRevenueChartData, getTopEntities, getInventoryStats as getAnalyticsInventoryStats } from '../services/analytics.service.js';
import { getOrders } from '../services/order.service.js';
import { getProducts } from '../services/product.service.js';
import { formatVND } from '../utils/format';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'sáng';
  if (h < 18) return 'chiều';
  return 'tối';
}

export interface DashboardKPIs {
  totalRevenue: number;
  totalProfit: number;
  totalOrders: number;
  lowStockCount: number;
  newCustomers: number;
  totalDebt: number;
  revenueDelta: string;
  profitDelta: string;
  ordersDelta: string;
}

export interface InventoryStats {
  totalSKU: number;
  totalStock: number;
  lowStock: number;
  totalValue: number;
  categoryBreakdown: { name: string; value: number; color: string }[];
}

const CATEGORY_COLORS = ['#C8E600', '#22C55E', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B'];

export function useDashboard() {
  const [loading, setLoading] = useState(true);

  // Date range state (default: last 30 days)
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 29 * 86400000).toISOString().split('T')[0];
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo);
  const [dateTo, setDateTo] = useState(today);

  const [revenueData, setRevenueData] = useState<any[]>([]);
  
  const [kpis, setKpis] = useState<DashboardKPIs>({
    totalRevenue: 0, totalProfit: 0, totalOrders: 0, lowStockCount: 0, newCustomers: 0, totalDebt: 0, revenueDelta: '0%', profitDelta: '0%', ordersDelta: '0'
  });
  const [inventoryStats, setInventoryStats] = useState<InventoryStats>({
    totalSKU: 0, totalStock: 0, lowStock: 0, totalValue: 0, categoryBreakdown: []
  });
  
  const [topCustomers, setTopCustomers] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [salesChannels, setSalesChannels] = useState<any[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  const greeting = getGreeting();
  const todayStr = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // Calculate timeframe string for chart RPC
  const getTimeframeStr = (from: string, to: string): string => {
    const diff = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000);
    if (diff <= 1) return '1d';
    if (diff <= 7) return '7d';
    if (diff <= 30) return '30d';
    if (diff <= 90) return '90d';
    return '365d';
  };

  const fetchDashboardData = useCallback(async (from: string, to: string) => {
    try {
      setLoading(true);
      const tfStr = getTimeframeStr(from, to);

      const [kpiResult, chartData, topData, invStats, ordersResult, prodResult] = await Promise.all([
        getDashboardKPIs(from, to).catch(() => null),
        getRevenueChartData(tfStr).catch(() => []),
        getTopEntities(5, from, to).catch(() => null),
        getAnalyticsInventoryStats().catch(() => null),
        getOrders({ limit: 5, date_from: from, date_to: to + 'T23:59:59' }).catch(() => ({ data: [] })),
        getProducts({ limit: 10 }).catch(() => ({ data: [] }))
      ]);

      // getDashboardKPIs returns a JSON object from RPC (not an array)
      if (kpiResult) {
        const d = kpiResult;
        const prevRev = d.revenue_prev || 0;
        const revDelta = prevRev > 0
          ? `${Math.round(((d.revenue_current - prevRev) / prevRev) * 100)}%`
          : '0%';
        const prevProfit = d.profit_prev || 0;
        const profitDelta = prevProfit > 0
          ? `${Math.round(((d.profit_current - prevProfit) / prevProfit) * 100)}%`
          : '0%';
        const prevOrders = d.orders_prev || 0;
        const ordersDelta = prevOrders > 0
          ? `${Math.round(((d.orders_current - prevOrders) / prevOrders) * 100)}%`
          : String(d.orders_current || 0);
        setKpis({
          totalRevenue: d.revenue_current || 0,
          totalProfit: d.profit_current || 0,
          totalOrders: d.orders_current || 0,
          lowStockCount: d.low_stock_count || invStats?.lowStock || 0,
          newCustomers: d.new_customers || 0,
          totalDebt: d.total_debt || 0,
          revenueDelta: revDelta,
          profitDelta: profitDelta,
          ordersDelta: ordersDelta,
        });
      }

      setRevenueData(Array.isArray(chartData) ? chartData : []);
      
      if (topData) {
        setTopCustomers(Array.isArray(topData.top_customers) ? topData.top_customers : []);
        setTopProducts((Array.isArray(topData.top_products) ? topData.top_products : []).map((p: any) => ({
          ...p,
          totalSold: p.total_sold || p.sold_count || 0,
          sold_count: p.total_sold || p.sold_count || 0,
        })));
        // Process channel colors — key is revenue_by_channel
        const channels = Array.isArray(topData.revenue_by_channel) ? topData.revenue_by_channel : [];
        const totalChRev = channels.reduce((s: number, c: any) => s + (c.revenue || 0), 0) || 1;
        setSalesChannels(channels.map((c: any, i: number) => ({
          name: c.channel,
          value: c.percentage || Math.round((c.revenue / totalChRev) * 100),
          color: CATEGORY_COLORS[i % CATEGORY_COLORS.length]
        })));
      }

      if (invStats) {
        setInventoryStats({
          totalSKU: invStats.totalSKU || 0,
          totalStock: (invStats.healthy || 0) + (invStats.lowStock || 0) + (invStats.outOfStock || 0),
          lowStock: invStats.lowStock || 0,
          totalValue: invStats.totalValue || 0,
          categoryBreakdown: (invStats.byCategory || []).map((c: any, i: number) => ({
            name: c.name,
            value: c.value,
            color: CATEGORY_COLORS[i % CATEGORY_COLORS.length]
          }))
        });
      }

      // getOrders returns { success, data, pagination } — extract .data
      const ordersList = Array.isArray(ordersResult?.data) ? ordersResult.data : (Array.isArray(ordersResult) ? ordersResult : []);
      setRecentOrders(ordersList);

      // getProducts returns { success, data, pagination } — extract .data
      const productsList = Array.isArray(prodResult?.data) ? prodResult.data : (Array.isArray(prodResult) ? prodResult : []);
      setLowStockProducts(productsList.filter((p: any) => p.current_stock <= p.min_stock));
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(dateFrom, dateTo);
  }, [dateFrom, dateTo, fetchDashboardData]);

  const handleDateChange = (from: string, to: string) => {
    setDateFrom(from);
    setDateTo(to);
  };

  return {
    greeting, todayStr, loading,
    kpis, inventoryStats, revenueData,
    topCustomers, topProducts, salesChannels,
    lowStockProducts, recentOrders,
    dateFrom, dateTo, handleDateChange,
  };
}
