import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, CheckCircle2, XCircle, CreditCard, FileText,
  Package, Printer, Download, DollarSign, Loader2, Truck, CalendarDays, Phone, MessageCircle,
} from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import InvoicePreviewModal from '../../components/orders/InvoicePreviewModal';
import type { InvoiceOrder } from '../../utils/exportInvoicePDF';
import RankBadge from '../../components/ui/RankBadge';
import Modal from '../../components/ui/Modal';
import { getOrderById, cancelOrder, recordAdditionalPayment, updateOrderStatus } from '../../services/order.service.js';
import { formatVND, formatDate, channelIcon } from '../../utils/format';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showCancel, setShowCancel] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [payAmount, setPayAmount] = useState(0);
  const [payNote, setPayNote] = useState('');
  const [payMethod, setPayMethod] = useState('Tiền mặt');

  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    const res = await getOrderById(id);
    if (res.success) {
      setOrder(res.data);
      setItems(res.data.items || []);
      setLogs(res.data.logs || []);
    } else {
      setError(res.message || 'Lỗi');
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [id]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 size={30} className="animate-spin text-primary" /></div>;
  }

  if (error || !order) {
    return (
      <div className="text-center py-20">
        <p className="text-3xl mb-2">📭</p>
        <p className="text-sm font-semibold text-text-main">Không tìm thấy đơn hàng</p>
        <button onClick={() => navigate('/orders')} className="mt-3 text-xs text-primary hover:underline cursor-pointer">← Về danh sách</button>
      </div>
    );
  }

  const debt = order.total_amount - order.paid_amount;

  return (
    <div className="animate-fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/orders')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Đơn hàng</button>
          <span className="text-xl font-bold text-primary font-mono">{order.code || '#' + order.id.substring(0, 8).toUpperCase()}</span>
          <StatusBadge status={order.status} type="order" />
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { const w = window.open('', '', 'width=400,height=600'); if (w) { w.document.write(`<html><head><title>HĐ ${order.code}</title><style>body{font:12px system-ui;padding:16px}table{width:100%;border-collapse:collapse}td{padding:3px 0;font-size:11px}.r{text-align:right}.b{font-weight:bold}hr{border:none;border-top:1px dashed #000;margin:8px 0}</style></head><body><div style="text-align:center"><h3 style="margin:0">StockMate Pro</h3><p style="font-size:10px;color:#666">Hóa đơn nhanh</p></div><hr/><p>Mã: ${order.code}<br/>Ngày: ${new Date(order.created_at).toLocaleString('vi-VN')}<br/>KH: ${order.customers?.full_name || 'Khách vãng lai'}</p><hr/><table>${items.map(i => `<tr><td>${i.products?.name}</td><td class="r">${i.quantity}</td><td class="r b">${new Intl.NumberFormat('vi-VN').format(i.total)}₫</td></tr>`).join('')}</table><hr/><table><tr><td>Tổng:</td><td class="r b">${new Intl.NumberFormat('vi-VN').format(order.total_amount)}₫</td></tr></table><p style="text-align:center;font-size:10px;color:#888;margin-top:12px">Cảm ơn quý khách! 🙏</p></body></html>`); w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 300); } }} className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-app border border-border-muted rounded-lg text-xs font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer"><Printer size={12} /> In nhanh</button>
          <button onClick={() => setShowInvoice(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 border border-primary/30 rounded-lg text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer"><FileText size={12} /> Xuất phiếu mua hàng</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* LEFT — Order info */}
        <div className="lg:col-span-2 space-y-5">
          {/* Card 1 — Order info */}
          <div className="card">
            <h3 className="text-sm font-semibold text-text-main mb-3 flex items-center gap-2"><FileText size={14} className="text-primary" /> Thông tin đơn hàng</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><p className="text-[10px] text-text-muted font-medium">Mã đơn</p><p className="text-sm font-medium text-primary font-mono">{order.code || order.id.substring(0, 8)}</p></div>
              <div><p className="text-[10px] text-text-muted font-medium">Ngày tạo</p><p className="text-sm text-text-main">{formatDate(order.created_at)}</p></div>
              <div><p className="text-[10px] text-text-muted font-medium">Kênh bán</p><p className="text-sm text-text-main">{channelIcon(order.sales_channel)} {order.sales_channel}</p></div>
              <div><p className="text-[10px] text-text-muted font-medium">Nhân viên</p><p className="text-sm text-text-main">Admin StockMate</p></div>
            </div>

            {/* Status timeline */}
            <div className="mt-4 pt-4 border-t border-border-muted/50">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center"><CheckCircle2 size={12} className="text-success" /></div>
                  <div><p className="text-xs font-medium text-text-main">Tạo đơn</p><p className="text-[10px] text-text-muted">{formatDate(order.created_at)}</p></div>
                </div>
                <div className="flex-1 h-px bg-border-muted" />
                {order.status === 'Hoàn thành' ? (
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center"><CheckCircle2 size={12} className="text-success" /></div>
                    <div><p className="text-xs font-medium text-success">Hoàn thành</p><p className="text-[10px] text-text-muted">{order.completed_at ? formatDate(order.completed_at) : ''}</p></div>
                  </div>
                ) : order.status === 'Đã huỷ' ? (
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-danger/20 flex items-center justify-center"><XCircle size={12} className="text-danger" /></div>
                    <div><p className="text-xs font-medium text-danger">Đã huỷ</p>{order.cancel_reason && <p className="text-[10px] text-text-muted">{order.cancel_reason}</p>}</div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-warning/20 flex items-center justify-center"><Clock size={12} className="text-warning" /></div>
                    <div><p className="text-xs font-medium text-warning">Đang xử lý</p></div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Card — Delivery */}
          {order.delivery_date && (
            <div className="card">
              <h3 className="text-sm font-semibold text-text-main mb-3 flex items-center gap-2"><Truck size={14} className="text-primary" /> Giao hàng</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center"><CalendarDays size={12} className="text-success" /></div>
                    <div className="w-px h-6 bg-border-muted" />
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${order.delivery_status === 'delivered' ? 'bg-success/20' : 'bg-warning/20'}`}>
                      {order.delivery_status === 'delivered' ? <CheckCircle2 size={12} className="text-success" /> : <Truck size={12} className="text-warning" />}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium text-text-main">📋 Tạo đơn</p>
                      <p className="text-[10px] text-text-muted">{formatDate(order.created_at)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-text-main">{order.delivery_status === 'delivered' ? '✅ Đã giao' : `📅 Dự kiến: ${new Date(order.delivery_date).toLocaleDateString('vi-VN')}`}</p>
                      {order.delivery_status === 'delivered' && order.delivered_at && <p className="text-[10px] text-text-muted">{formatDate(order.delivered_at)}</p>}
                    </div>
                  </div>
                </div>
                {order.delivery_note && (
                  <div className="px-3 py-2 bg-bg-app rounded-lg">
                    <p className="text-[10px] text-text-muted">📝 {order.delivery_note}</p>
                  </div>
                )}
                {order.delivery_status !== 'delivered' && order.status !== 'Đã huỷ' && (
                  <button onClick={async () => {
                    if (!confirm('Xác nhận đã giao hàng thành công?')) return;
                    const supabase = (await import('../../lib/supabaseClient.js')).default;
                    await supabase.from('orders').update({ delivery_status: 'delivered', delivered_at: new Date().toISOString() }).eq('id', order.id);
                    loadData();
                  }} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-success/10 border border-success/30 text-success text-xs font-semibold rounded-xl hover:bg-success/20 transition-colors cursor-pointer">
                    <Truck size={12} /> ✅ Xác nhận đã giao
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Card 2 — Customer */}
          <div className="card">
            <h3 className="text-sm font-semibold text-text-main mb-3">Khách hàng</h3>
            {order.customers ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">{order.customers.full_name.charAt(0)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-main">{order.customers.full_name}</p>
                    <p className="text-xs text-text-muted">{order.customers.phone}</p>
                  </div>
                  <RankBadge rank={order.customers.rank} />
                </div>
                {order.customers.phone && (
                  <div className="flex gap-2 mt-3">
                    <a href={`tel:${order.customers.phone}`} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-info/10 border border-info/30 text-info text-xs font-semibold rounded-xl hover:bg-info/20 transition-colors active:scale-95">
                      <Phone size={12} /> 📞 Gọi ngay
                    </a>
                    <a href={`https://zalo.me/${order.customers.phone}`} target="_blank" rel="noopener" className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold rounded-xl hover:bg-blue-500/20 transition-colors active:scale-95">
                      <MessageCircle size={12} /> 💬 Zalo
                    </a>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-text-muted">Khách vãng lai</p>
            )}
          </div>

          {/* Card 3 — Products */}
          <div className="card !p-0 overflow-hidden">
            <div className="px-5 py-3 border-b border-border-muted/50">
              <h3 className="text-sm font-semibold text-text-main flex items-center gap-2"><Package size={14} className="text-primary" /> Sản phẩm ({items.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-muted/50">
                    <th className="text-left px-5 py-2 font-semibold text-text-muted">Sản phẩm</th>
                    <th className="text-center px-3 py-2 font-semibold text-text-muted">SL</th>
                    <th className="text-right px-3 py-2 font-semibold text-text-muted">Đơn giá</th>
                    <th className="text-right px-3 py-2 font-semibold text-text-muted">Thành tiền</th>
                    <th className="text-right px-5 py-2 font-semibold text-text-muted hidden md:table-cell">Lợi nhuận</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id} className="border-b border-border-muted/30">
                      <td className="px-5 py-3">
                        <p className="text-sm font-medium text-text-main">{item.products?.name}</p>
                        <p className="text-[10px] text-text-muted">{item.products?.sku}</p>
                      </td>
                      <td className="px-3 py-3 text-center text-text-muted">{item.quantity} {item.products?.unit}</td>
                      <td className="px-3 py-3 text-right text-text-muted">{formatVND(item.sale_price)}</td>
                      <td className="px-3 py-3 text-right font-bold text-text-main">{formatVND(item.total)}</td>
                      <td className="px-5 py-3 text-right font-semibold text-success hidden md:table-cell">{formatVND(item.profit)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border-muted/50">
                    <td colSpan={3} className="px-5 py-2 text-right text-xs text-text-muted">Tạm tính:</td>
                    <td className="px-3 py-2 text-right font-medium text-text-main">{formatVND(order.subtotal)}</td>
                    <td className="hidden md:table-cell"></td>
                  </tr>
                  {order.discount > 0 && (
                    <tr>
                      <td colSpan={3} className="px-5 py-1 text-right text-xs text-text-muted">Giảm giá:</td>
                      <td className="px-3 py-1 text-right text-danger font-medium">-{formatVND(order.discount)}</td>
                      <td className="hidden md:table-cell"></td>
                    </tr>
                  )}
                  <tr className="border-t border-border-muted/50">
                    <td colSpan={3} className="px-5 py-3 text-right text-sm font-bold text-text-main">TỔNG CỘNG:</td>
                    <td className="px-3 py-3 text-right text-lg font-bold text-primary">{formatVND(order.total_amount)}</td>
                    <td className="hidden md:table-cell"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT — Payment & Actions */}
        <div className="space-y-5">
          {/* Card — Payment */}
          <div className="card">
            <h3 className="text-sm font-semibold text-text-main mb-3 flex items-center gap-2"><CreditCard size={14} className="text-primary" /> Thanh toán</h3>
            <div className="space-y-2">
              <div className="flex justify-between"><span className="text-xs text-text-muted">Tổng đơn:</span><span className="text-sm font-bold text-primary">{formatVND(order.total_amount)}</span></div>
              <div className="flex justify-between"><span className="text-xs text-text-muted">Đã trả:</span><span className="text-sm font-semibold text-success">{formatVND(order.paid_amount)}</span></div>
              {debt > 0 && <div className="flex justify-between"><span className="text-xs text-text-muted">Còn lại:</span><span className="text-sm font-bold text-warning">{formatVND(debt)}</span></div>}
              <div className="pt-2 border-t border-border-muted/50 flex flex-wrap gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 bg-bg-app border border-border-muted rounded-full text-[10px] font-semibold text-text-muted">{order.payment_method}</span>
                <StatusBadge status={order.payment_status} type="payment" />
              </div>
            </div>

            {debt > 0 && order.status !== 'Đã huỷ' && (
              <button onClick={() => { setShowPayment(true); setPayAmount(debt); }}
                className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 bg-success/10 border border-success/30 text-success text-xs font-semibold rounded-xl hover:bg-success/20 transition-colors cursor-pointer">
                <DollarSign size={12} /> Ghi nhận thanh toán thêm
              </button>
            )}
          </div>

          {/* Card — Actions */}
          {order.status === 'Đang xử lý' && (
            <div className="card space-y-2">
              <button onClick={async () => {
                if (!confirm('Xác nhận hoàn thành bộ đơn này?')) return;
                const r = await updateOrderStatus(order.id, 'Hoàn thành');
                if (r.success) loadData(); else alert(`Lỗi: ${r.message}`);
              }} className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-success/15 text-success text-sm font-semibold rounded-xl hover:bg-success/25 transition-colors cursor-pointer">
                <CheckCircle2 size={14} /> Xác nhận Hoàn thành
              </button>
              <button onClick={() => setShowCancel(true)} className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-bg-app border border-danger/30 text-danger text-sm font-semibold rounded-xl hover:bg-danger/10 transition-colors cursor-pointer">
                <XCircle size={14} /> Huỷ đơn hàng
              </button>
            </div>
          )}

          {order.status === 'Hoàn thành' && (
            <div className="card space-y-2">
              <button className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-text-muted bg-bg-app border border-border-muted rounded-xl hover:text-text-main transition-colors cursor-pointer"><Download size={12} /> Xuất Excel</button>
              <button onClick={() => setShowInvoice(true)} className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-primary bg-primary/10 border border-primary/30 rounded-xl hover:bg-primary/20 transition-colors cursor-pointer"><FileText size={12} /> Xuất phiếu mua hàng</button>
            </div>
          )}

          {/* Payment History */}
          {logs.length > 0 && (
            <div className="card">
              <h3 className="text-sm font-semibold text-text-main mb-3">Lịch sử thanh toán</h3>
              <div className="space-y-2">
                {logs.map(log => (
                  <div key={log.id} className="flex items-start gap-2 p-2.5 bg-bg-app rounded-xl border border-border-muted/40">
                    <div className="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center mt-0.5 shrink-0"><DollarSign size={10} className="text-success" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-success">{formatVND(log.amount)}</p>
                      <p className="text-[10px] text-text-muted">{log.payment_method} · {log.note}</p>
                      <p className="text-[9px] text-text-muted/60 mt-0.5">{formatDate(log.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cancel Modal */}
      <Modal open={showCancel} onClose={() => setShowCancel(false)} title="Huỷ đơn hàng">
        <p className="text-sm text-text-muted mb-3">Bạn có chắc muốn huỷ đơn <span className="font-bold text-primary">{order.code}</span>?</p>
        <textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Lý do huỷ đơn (bắt buộc)..." rows={3}
          className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main placeholder:text-text-muted/60 focus:border-danger/50 focus:outline-none resize-none mb-3" />
        <div className="flex gap-3">
          <button onClick={() => setShowCancel(false)} className="flex-1 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-muted cursor-pointer">Quay lại</button>
          <button disabled={!cancelReason.trim()} onClick={async () => {
            const r = await cancelOrder(order.id, cancelReason);
            if (r.success) { setShowCancel(false); loadData(); } else alert(`Lỗi: ${r.message}`);
          }} className="flex-1 py-2 bg-danger/15 border border-danger/30 text-danger text-sm font-semibold rounded-xl disabled:opacity-40 cursor-pointer">Xác nhận huỷ</button>
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal open={showPayment} onClose={() => setShowPayment(false)} title={`Ghi nhận thanh toán — ${order.code}`}>
        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div className="bg-bg-app rounded-xl p-2 border border-border-muted"><p className="text-[9px] text-text-muted">Tổng đơn</p><p className="text-xs font-bold text-text-main">{formatVND(order.total_amount)}</p></div>
          <div className="bg-bg-app rounded-xl p-2 border border-border-muted"><p className="text-[9px] text-text-muted">Đã trả</p><p className="text-xs font-bold text-success">{formatVND(order.paid_amount)}</p></div>
          <div className="bg-bg-app rounded-xl p-2 border border-warning/30"><p className="text-[9px] text-text-muted">Còn lại</p><p className="text-xs font-bold text-warning">{formatVND(debt)}</p></div>
        </div>
        <div className="space-y-3 mb-4">
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Số tiền thanh toán</label>
            <input type="number" value={payAmount} onChange={e => setPayAmount(+e.target.value)} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Phương thức</label>
            <div className="flex gap-2">
              {['Tiền mặt', 'Chuyển khoản'].map(m => (
                <button key={m} onClick={() => setPayMethod(m)} className={`flex-1 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${payMethod === m ? 'bg-primary text-black border-primary' : 'bg-bg-app text-text-muted border-border-muted'}`}>{m}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Ghi chú</label>
            <textarea value={payNote} onChange={e => setPayNote(e.target.value)} placeholder="Ghi chú..." rows={2} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none resize-none" />
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowPayment(false)} className="flex-1 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-muted cursor-pointer">Huỷ</button>
          <button disabled={!payAmount || payAmount <= 0 || payAmount > debt} onClick={async () => {
            const r = await recordAdditionalPayment(order.id, payAmount, payMethod, payNote);
            if (r.success) { setShowPayment(false); setPayAmount(0); setPayNote(''); loadData(); } else alert(`Lỗi: ${r.message}`);
          }} className="flex-1 py-2 btn-primary text-sm font-semibold disabled:opacity-40">Xác nhận thanh toán</button>
        </div>
      </Modal>

      {/* Invoice Preview Modal */}
      <InvoicePreviewModal
        open={showInvoice}
        onClose={() => setShowInvoice(false)}
        order={{
          code: order.code || '#' + order.id.substring(0, 8).toUpperCase(),
          created_at: order.created_at,
          sales_channel: order.sales_channel,
          payment_method: order.payment_method,
          payment_status: order.payment_status,
          subtotal: order.subtotal,
          discount: order.discount,
          total_amount: order.total_amount,
          paid_amount: order.paid_amount,
          note: order.note,
          customer_name: order.customers?.full_name || 'Khách vãng lai',
          customer_phone: order.customers?.phone || '',
          staff_name: 'Admin StockMate',
          items: items.map(i => ({
            name: i.products?.name || '',
            sku: i.products?.sku || '',
            unit: i.products?.unit || 'cái',
            quantity: i.quantity,
            sale_price: i.sale_price,
            total: i.total,
          })),
        } as InvoiceOrder}
      />

      {/* Mobile Sticky Bottom Action Bar */}
      {order.status !== 'Đã huỷ' && (
        <div className="fixed bottom-16 left-0 right-0 z-40 lg:hidden bg-bg-sidebar/95 backdrop-blur-xl border-t border-border-muted p-3 safe-area-bottom">
          <div className="flex gap-2">
            {order.delivery_status !== 'delivered' && order.delivery_date && (
              <button onClick={async () => {
                if (!confirm('Xác nhận đã giao hàng thành công?')) return;
                const supabase = (await import('../../lib/supabaseClient.js')).default;
                await supabase.from('orders').update({ delivery_status: 'delivered', delivered_at: new Date().toISOString() }).eq('id', order.id);
                loadData();
              }} className="flex-1 flex items-center justify-center gap-2 py-3 bg-success text-black text-sm font-bold rounded-xl active:scale-95 transition-transform cursor-pointer">
                <Truck size={16} /> ✅ Xác nhận đã giao
              </button>
            )}
            {order.status === 'Đang xử lý' && (
              <button onClick={async () => {
                if (!confirm('Xác nhận hoàn thành đơn hàng?')) return;
                const { updateOrderStatus } = await import('../../services/order.service.js');
                await updateOrderStatus(order.id, 'Hoàn thành');
                loadData();
              }} className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary text-black text-sm font-bold rounded-xl active:scale-95 transition-transform cursor-pointer">
                <CheckCircle2 size={16} /> Hoàn thành
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
