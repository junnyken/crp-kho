import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, MoreHorizontal, CheckCircle2, XCircle, Loader2, CalendarDays, Truck, FileSpreadsheet } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import DateRangePicker, { getPresetRange } from '../../components/ui/DateRangePicker';
import { getOrders, updateOrderStatus, cancelOrder } from '../../services/order.service.js';
import { formatVND, relativeTime, channelIcon } from '../../utils/format';
import type { OrderStatus } from '../../types';
import { exportOrdersToExcel } from '../../utils/exportExcel';

const statusTabs: { label: string; value: OrderStatus | 'all' | 'delivery_today' | 'delivery_late' }[] = [
  { label: 'Tất cả', value: 'all' },
  { label: 'Đang xử lý', value: 'Đang xử lý' },
  { label: 'Hoàn thành', value: 'Hoàn thành' },
  { label: 'Đã huỷ', value: 'Đã huỷ' },
  { label: '📅 Giao hôm nay', value: 'delivery_today' },
  { label: '⚠️ Giao trễ', value: 'delivery_late' },
];

function deliveryBadge(order: any) {
  if (!order.delivery_date) return null;
  const today = new Date().toISOString().split('T')[0];
  const dd = order.delivery_date;
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  if (order.delivery_status === 'delivered') return <span className="text-[10px] font-semibold text-green-400">✅ Đã giao</span>;
  if (dd < today) { const days = Math.ceil((new Date(today).getTime() - new Date(dd).getTime()) / 86400000); return <span className="text-[10px] font-bold text-red-400 animate-pulse">🔴 Trễ {days} ngày</span>; }
  if (dd === today) return <span className="text-[10px] font-bold text-amber-400 animate-pulse">🟠 Hôm nay</span>;
  if (dd === tomorrow) return <span className="text-[10px] font-semibold text-yellow-400">🟡 Ngày mai</span>;
  return <span className="text-[10px] font-semibold text-blue-400">🔵 {new Date(dd).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</span>;
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all' | 'delivery_today' | 'delivery_late'>('all');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  // Date range filter
  const [initFrom, initTo] = getPresetRange('30d');
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);

  // Live data
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const filters: any = { limit: 50 };
      if (statusFilter === 'delivery_today' || statusFilter === 'delivery_late') {
        // Don't pass status filter — we filter client-side
      } else if (statusFilter !== 'all') {
        filters.status = statusFilter;
      }
      if (search.trim()) filters.search = search;
      if (dateFrom) filters.date_from = dateFrom;
      if (dateTo) filters.date_to = dateTo + 'T23:59:59';
      const res = await getOrders(filters);
      if (res.success) setOrders(res.data || []);
    } catch (err) {
      console.error('Lỗi tải đơn hàng:', err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, dateFrom, dateTo]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const today = new Date().toISOString().split('T')[0];
  const filteredOrders = useMemo(() => {
    let list = orders;
    if (statusFilter === 'delivery_today') list = list.filter(o => o.delivery_date === today && o.delivery_status !== 'delivered');
    if (statusFilter === 'delivery_late') list = list.filter(o => o.delivery_date && o.delivery_date < today && o.delivery_status !== 'delivered');
    return list;
  }, [orders, statusFilter, today]);

  const statusCounts = useMemo(() => ({
    all: orders.length,
    'Đang xử lý': orders.filter(o => o.status === 'Đang xử lý').length,
    'Hoàn thành': orders.filter(o => o.status === 'Hoàn thành').length,
    'Đã huỷ': orders.filter(o => o.status === 'Đã huỷ').length,
    delivery_today: orders.filter(o => o.delivery_date === today && o.delivery_status !== 'delivered').length,
    delivery_late: orders.filter(o => o.delivery_date && o.delivery_date < today && o.delivery_status !== 'delivered').length,
  }), [orders, today]);

  async function handleComplete(orderId: string) {
    if (!confirm('Xác nhận hoàn thành đơn hàng này?')) return;
    const res = await updateOrderStatus(orderId, 'Hoàn thành');
    if (res.success) { setMenuOpen(null); loadOrders(); }
    else alert(`Lỗi: ${res.message}`);
  }

  async function handleCancel(orderId: string) {
    if (!confirm('Bạn có chắc muốn huỷ đơn hàng này?')) return;
    const res = await cancelOrder(orderId);
    if (res.success) { setMenuOpen(null); loadOrders(); }
    else alert(`Lỗi: ${res.message}`);
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-text-main">Đơn hàng</h1>
          <span className="px-2.5 py-0.5 bg-primary/15 text-primary text-xs font-bold rounded-full">{orders.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => exportOrdersToExcel(orders.map(o => ({ ...o, customer_name: o.customers?.full_name || 'Khách vãng lai' })))} className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-text-main transition-colors cursor-pointer"><FileSpreadsheet size={13} /> Xuất Excel</button>
          <button onClick={() => navigate('/orders/create')} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Tạo đơn hàng
          </button>
        </div>
      </div>

      {/* Date Range */}
      <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />

      {/* Filters */}
      <div className="card !py-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 min-w-0 w-full sm:w-auto">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm mã đơn, KH, SĐT..."
            className="w-full pl-9 pr-3 py-2 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none transition-colors" />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
          {statusTabs.map(tab => (
            <button key={tab.value} onClick={() => setStatusFilter(tab.value)}
              className={`flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === tab.value ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted hover:text-text-main'
              }`}>
              {tab.label}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                statusFilter === tab.value ? 'bg-black/20 text-black' : 'bg-border-muted text-text-muted'
              }`}>{statusCounts[tab.value]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary" />
          <span className="ml-3 text-sm text-text-muted">Đang tải đơn hàng...</span>
        </div>
      ) : (
        <>
          {/* Table (desktop) */}
          <div className="card !p-0 overflow-hidden hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-muted/50">
                    <th className="text-left px-5 py-3 font-semibold text-text-muted">Mã đơn</th>
                    <th className="text-left px-5 py-3 font-semibold text-text-muted">Khách hàng</th>
                    <th className="text-right px-5 py-3 font-semibold text-text-muted">Tổng tiền</th>
                    <th className="text-center px-5 py-3 font-semibold text-text-muted">Thanh toán</th>
                    <th className="text-center px-5 py-3 font-semibold text-text-muted">Trạng thái</th>
                    <th className="text-center px-5 py-3 font-semibold text-text-muted">Kênh</th>
                    <th className="text-center px-5 py-3 font-semibold text-text-muted">Ngày giao</th>
                    <th className="text-right px-5 py-3 font-semibold text-text-muted">Thời gian</th>
                    <th className="text-center px-5 py-3 font-semibold text-text-muted w-20">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order: any) => (
                    <tr key={order.id} className="border-b border-border-muted/30 hover:bg-bg-app/50 transition-colors">
                      <td className="px-5 py-3 font-mono text-primary font-bold text-xs">{order.code || '#' + order.id.substring(0, 8).toUpperCase()}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-border-muted flex items-center justify-center text-[10px] font-bold text-text-muted shrink-0">
                            {order.customers?.full_name?.charAt(0) || 'K'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-main truncate">{order.customers?.full_name || 'Khách vãng lai'}</p>
                            <p className="text-[10px] text-text-muted">{order.customers?.phone || ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-text-main">{formatVND(order.total_amount)}</td>
                      <td className="px-5 py-3 text-center"><StatusBadge status={order.payment_status} type="payment" /></td>
                      <td className="px-5 py-3 text-center"><StatusBadge status={order.status} type="order" /></td>
                      <td className="px-5 py-3 text-center" title={order.sales_channel}>
                        <span className="text-sm">{channelIcon(order.sales_channel)}</span>
                      </td>
                      <td className="px-5 py-3 text-center">{deliveryBadge(order) || <span className="text-[10px] text-text-muted">—</span>}</td>
                      <td className="px-5 py-3 text-right text-xs text-text-muted">{relativeTime(order.created_at)}</td>
                      <td className="px-5 py-3 text-center">
                        <div className="flex items-center justify-center gap-1 relative">
                          <button onClick={() => navigate(`/orders/${order.id}`)} className="p-1.5 rounded-lg hover:bg-bg-app transition-colors cursor-pointer" title="Chi tiết">
                            <Eye size={14} className="text-text-muted" />
                          </button>
                          <div className="relative">
                            <button onClick={() => setMenuOpen(menuOpen === order.id ? null : order.id)} className="p-1.5 rounded-lg hover:bg-bg-app transition-colors cursor-pointer">
                              <MoreHorizontal size={14} className="text-text-muted" />
                            </button>
                            {menuOpen === order.id && (
                              <div className="absolute right-0 top-full mt-1 bg-bg-card border border-border-muted rounded-xl shadow-xl z-20 py-1 w-44">
                                {order.status === 'Đang xử lý' && (
                                  <>
                                    <button onClick={() => handleComplete(order.id)} className="flex items-center gap-2 px-3 py-2 text-xs text-success hover:bg-bg-app w-full cursor-pointer"><CheckCircle2 size={12} /> Xác nhận hoàn thành</button>
                                    <button onClick={() => handleCancel(order.id)} className="flex items-center gap-2 px-3 py-2 text-xs text-danger hover:bg-bg-app w-full cursor-pointer"><XCircle size={12} /> Huỷ đơn hàng</button>
                                  </>
                                )}
                                <button onClick={() => { navigate(`/orders/${order.id}`); setMenuOpen(null); }} className="flex items-center gap-2 px-3 py-2 text-xs text-text-muted hover:bg-bg-app w-full cursor-pointer"><Eye size={12} /> Xem chi tiết</button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredOrders.map((order: any) => {
              const today = new Date().toISOString().split('T')[0];
              const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
              const dd = order.delivery_date;
              const isLate = dd && dd < today && order.delivery_status !== 'delivered';
              const isToday = dd === today && order.delivery_status !== 'delivered';
              const isTomorrow = dd === tomorrow && order.delivery_status !== 'delivered';
              const borderClass = isLate ? 'border-l-4 border-l-red-500 animate-pulse' : isToday ? 'border-l-4 border-l-orange-500' : isTomorrow ? 'border-l-4 border-l-yellow-500' : 'border-l-4 border-l-gray-700';
              const phone = order.customers?.phone;

              return (
                <div key={order.id} className={`card !p-0 overflow-hidden ${borderClass}`}>
                  {/* Card Header */}
                  <div className="p-3.5 cursor-pointer active:bg-bg-app/50" onClick={() => navigate(`/orders/${order.id}`)}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-primary font-bold text-xs">{order.code || '#' + order.id.substring(0, 8).toUpperCase()}</span>
                      <StatusBadge status={order.status} type="order" />
                    </div>

                    {/* Customer + phone */}
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm">{channelIcon(order.sales_channel)}</span>
                      <span className="text-sm font-semibold text-text-main truncate">{order.customers?.full_name || 'Khách vãng lai'}</span>
                      {phone && <span className="text-[10px] text-text-muted ml-auto shrink-0">{phone}</span>}
                    </div>

                    {/* Customer address */}
                    {order.customers?.address && (
                      <p className="text-[10px] text-text-muted mb-1.5 truncate">📍 {order.customers.address}</p>
                    )}

                    {/* Product summary */}
                    <div className="mb-1.5">
                      {order.order_items && order.order_items.length > 0 ? (
                        <p className="text-[11px] text-text-muted truncate">
                          📦 {order.order_items.slice(0, 2).map((i: any) => `${i.products?.name || 'SP'} x${i.quantity}`).join(', ')}
                          {order.order_items.length > 2 ? ` (+${order.order_items.length - 2} SP)` : ''}
                        </p>
                      ) : (
                        <p className="text-[11px] text-text-muted">📦 {order.order_items?.length || 0} sản phẩm</p>
                      )}
                    </div>

                    {/* Delivery info */}
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <CalendarDays size={11} className="text-text-muted shrink-0" />
                      {dd ? deliveryBadge(order) : <span className="text-[10px] text-text-muted/60">Chưa hẹn ngày giao</span>}
                      {order.delivery_note && <span className="text-[9px] text-text-muted/50 truncate ml-1">· {order.delivery_note}</span>}
                    </div>

                    {/* Total */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-text-muted">{relativeTime(order.created_at)}</span>
                      <span className="text-base font-bold text-primary">{formatVND(order.total_amount)}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex border-t border-border-muted/50">
                    {phone && (
                      <>
                        <a href={`tel:${phone}`} onClick={e => e.stopPropagation()}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold text-info hover:bg-info/10 transition-colors active:scale-95">
                          📞 Gọi
                        </a>
                        <div className="w-px bg-border-muted/50" />
                        <a href={`https://zalo.me/${phone}`} target="_blank" rel="noopener" onClick={e => e.stopPropagation()}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold text-blue-400 hover:bg-blue-500/10 transition-colors active:scale-95">
                          💬 Zalo
                        </a>
                        <div className="w-px bg-border-muted/50" />
                      </>
                    )}
                    <button onClick={() => navigate(`/orders/${order.id}`)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer active:scale-95">
                      👁 Chi tiết
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {orders.length === 0 && (
            <div className="card text-center py-12">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-sm font-semibold text-text-main">Không tìm thấy đơn hàng</p>
              <p className="text-xs text-text-muted mt-1">Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
