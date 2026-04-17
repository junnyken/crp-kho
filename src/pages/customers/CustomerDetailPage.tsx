import { useMemo, useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Pencil, Phone, Mail, Link2, MapPin, Cake, CalendarDays,
  ShoppingCart, CheckCircle2, XCircle, TrendingUp, StickyNote, Trash2, Send, ExternalLink,
} from 'lucide-react';
import RankBadge from '../../components/ui/RankBadge';
import SourceBadge from '../../components/ui/SourceBadge';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatVND, formatDate, relativeTime } from '../../utils/format';
import { getCustomerById, addCustomerNote, deleteCustomerNote } from '../../services/customer.service.js';
import { useAuthStore } from '../../store/authStore';
import type { CustomerRank } from '../../types';

const rankThresholds: { rank: CustomerRank; min: number }[] = [
  { rank: 'Kim cương', min: 50000000 },
  { rank: 'Vàng', min: 30000000 },
  { rank: 'Bạc', min: 10000000 },
  { rank: 'Đồng', min: 0 },
];

function getNextRankInfo(rank: CustomerRank, spent: number) {
  const idx = rankThresholds.findIndex(r => r.rank === rank);
  if (idx <= 0) return null; // already diamond
  const next = rankThresholds[idx - 1];
  const remaining = next.min - spent;
  const progress = Math.min((spent / next.min) * 100, 100);
  return { nextRank: next.rank, remaining, progress };
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  // Fetch data
  const loadProfile = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { success, data } = await getCustomerById(id);
      if (success && data) {
        setCustomer(data.customer || data);
        setOrders(data.recent_orders || data.orders || []);
        
        // Handle notes format
        const profileNotes = data.notes || [];
        setNotes(profileNotes.map((n: any) => ({
          id: n.id,
          content: n.content,
          created_at: n.created_at,
          created_by: n.created_by,
          created_by_name: n.users?.full_name || n.created_by_name || 'Admin'
        })));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const totalDebt = useMemo(() => orders.filter(o => o.status !== 'Đã huỷ' && o.payment_status !== 'Đã thanh toán').reduce((s, o) => s + (o.debt_amount || 0), 0), [orders]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-20">
        <p className="text-3xl mb-2">👤</p>
        <p className="text-sm font-semibold text-text-main">Không tìm thấy khách hàng</p>
        <button onClick={() => navigate('/customers')} className="mt-3 text-xs text-primary hover:underline cursor-pointer">← Về danh sách</button>
      </div>
    );
  }

  const completed = orders.filter(o => o.status === 'Hoàn thành').length;
  const cancelled = orders.filter(o => o.status === 'Đã huỷ').length;
  const avgValue = orders.length > 0 ? Math.round((customer.total_spent || 0) / orders.length) : 0;
  const nextRank = getNextRankInfo(customer.rank || 'Đồng', customer.total_spent || 0);

  async function handleAddNote() {
    if (!newNote.trim() || !user || !id) return;
    setAddingNote(true);
    const { success } = await addCustomerNote(id, newNote, user.id);
    if (success) {
      setNewNote('');
      loadProfile();
    }
    setAddingNote(false);
  }

  async function handleDeleteNote(noteId: string) {
    if (!user) return;
    if (window.confirm('Bạn có chắc xoá ghi chú này?')) {
      const { success } = await deleteCustomerNote(noteId, user.id, user.role);
      if (success) {
        setNotes(prev => prev.filter(n => n.id !== noteId));
      }
    }
  }

  function getItemSummary(order: any) {
    if (!order.items || order.items.length === 0) return 'Đơn hàng';
    const first = order.items[0]?.products?.name || order.items[0]?.product_name || 'Sản phẩm';
    return order.items.length > 1 ? `${first} +${order.items.length - 1}` : first;
  }

  return (
    <div className="animate-fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/customers')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Khách hàng</button>
          <span className="text-xl font-bold text-text-main">{customer.full_name}</span>
        </div>
        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-app border border-border-muted rounded-lg text-xs font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer"><Pencil size={12} /> Chỉnh sửa</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* COL 1 — Profile */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card text-center">
            <div className={`w-20 h-20 rounded-full mx-auto mb-3 flex items-center justify-center text-2xl font-bold ${
              customer.rank === 'Kim cương' ? 'bg-rank-diamond/20 text-rank-diamond shadow-[0_0_16px_#67E8F940]' :
              customer.rank === 'Vàng' ? 'bg-rank-gold/20 text-rank-gold' : 'bg-primary/20 text-primary'
            }`}>{customer.full_name?.charAt(0) || '?'}</div>
            <h2 className="text-lg font-bold text-text-main mb-1">{customer.full_name}</h2>
            <RankBadge rank={customer.rank || 'Đồng'} size="lg" />
            <div className="mt-3"><SourceBadge source={customer.source || 'Trực tiếp'} /></div>

            {/* Rank Progress */}
            {nextRank && (
              <div className="mt-4 pt-4 border-t border-border-muted/50">
                <div className="flex justify-between text-[10px] text-text-muted mb-1">
                  <span>{customer.rank || 'Đồng'}</span>
                  <span>{nextRank.nextRank}</span>
                </div>
                <div className="w-full h-2 bg-bg-app rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${nextRank.progress}%` }} />
                </div>
                <p className="text-[10px] text-text-muted mt-1">Còn <span className="text-primary font-bold">{formatVND(nextRank.remaining)}</span> nữa để lên {nextRank.nextRank}</p>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="card space-y-2.5">
            <div className="flex items-center gap-2.5 text-sm"><Phone size={13} className="text-text-muted shrink-0" /><a href={`tel:${customer.phone}`} className="text-primary hover:underline">{customer.phone || '—'}</a></div>
            {customer.email && <div className="flex items-center gap-2.5 text-sm"><Mail size={13} className="text-text-muted shrink-0" /><span className="text-text-main truncate">{customer.email}</span></div>}
            {customer.social_link && <div className="flex items-center gap-2.5 text-sm"><Link2 size={13} className="text-text-muted shrink-0" /><a href={customer.social_link} target="_blank" rel="noreferrer" className="text-info hover:underline truncate flex items-center gap-1">{customer.source} <ExternalLink size={10} /></a></div>}
            {customer.address && <div className="flex items-center gap-2.5 text-sm"><MapPin size={13} className="text-text-muted shrink-0" /><span className="text-text-muted">{customer.address}</span></div>}
            <div className="flex items-center gap-2.5 text-sm"><Cake size={13} className="text-text-muted shrink-0" /><span className="text-text-muted">{customer.birthday ? formatDate(customer.birthday) : '—'}</span></div>
            <div className="flex items-center gap-2.5 text-sm"><CalendarDays size={13} className="text-text-muted shrink-0" /><span className="text-text-muted">Tạo: {formatDate(customer.created_at)}</span></div>
          </div>
        </div>

        {/* COL 2 — Purchase History */}
        <div className="lg:col-span-2 space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="card !py-3 !px-3 text-center"><p className="text-[10px] text-text-muted">Tổng đơn</p><p className="text-lg font-bold text-text-main">{orders.length}</p></div>
            <div className="card !py-3 !px-3 text-center"><p className="text-[10px] text-text-muted">Hoàn thành</p><p className="text-lg font-bold text-success">{completed}</p></div>
            <div className="card !py-3 !px-3 text-center"><p className="text-[10px] text-text-muted">Đã huỷ</p><p className="text-lg font-bold text-danger">{cancelled}</p></div>
            <div className="card !py-3 !px-3 text-center"><p className="text-[10px] text-text-muted">TB/đơn</p><p className="text-lg font-bold text-primary">{formatVND(avgValue)}</p></div>
          </div>

          {/* Debt Alert */}
          {totalDebt > 0 && (
            <div className="card !border-warning/30 bg-warning/5 !p-4">
              <p className="text-sm font-bold text-warning mb-2">⚠ Khách đang nợ: {formatVND(totalDebt)}</p>
              <div className="space-y-1.5">
                {orders.filter(o => o.status !== 'Đã huỷ' && o.payment_status !== 'Đã thanh toán' && (o.debt_amount || 0) > 0).map(o => (
                  <div key={o.id} className="flex items-center justify-between p-2 bg-bg-app/50 rounded-lg">
                    <div className="flex items-center gap-2"><span className="text-xs font-mono text-primary">{o.code || o.id.substring(0,8)}</span><span className="text-xs text-text-muted">{formatVND(o.debt_amount || 0)}</span></div>
                    <button className="text-[10px] text-success font-semibold hover:underline cursor-pointer">Thu tiền</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Order Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="px-5 py-3 border-b border-border-muted/50">
              <h3 className="text-sm font-semibold text-text-main">Lịch sử đơn hàng</h3>
            </div>
            <div className="overflow-x-auto min-h-[150px]">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-muted/50">
                    <th className="text-left px-5 py-2 font-semibold text-text-muted">Mã đơn</th>
                    <th className="text-left px-3 py-2 font-semibold text-text-muted">Sản phẩm</th>
                    <th className="text-right px-3 py-2 font-semibold text-text-muted">Tổng tiền</th>
                    <th className="text-center px-3 py-2 font-semibold text-text-muted">Thanh toán</th>
                    <th className="text-center px-3 py-2 font-semibold text-text-muted">Trạng thái</th>
                    <th className="text-right px-5 py-2 font-semibold text-text-muted">Ngày</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-text-muted text-sm">Chưa có đơn hàng nào</td></tr>
                  ) : orders.map(o => (
                    <tr key={o.id} onClick={() => navigate(`/orders/${o.id}`)} className="border-b border-border-muted/30 hover:bg-bg-app/50 transition-colors cursor-pointer">
                      <td className="px-5 py-2.5 font-mono text-primary text-xs font-bold">{o.code || o.id.substring(0, 8)}</td>
                      <td className="px-3 py-2.5 text-xs text-text-muted max-w-[140px] truncate">{getItemSummary(o)}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-text-main">{formatVND(o.total_amount || 0)}</td>
                      <td className="px-3 py-2.5 text-center"><StatusBadge status={o.payment_status || 'Chưa thanh toán'} type="payment" /></td>
                      <td className="px-3 py-2.5 text-center"><StatusBadge status={o.status || 'Đang xử lý'} type="order" /></td>
                      <td className="px-5 py-2.5 text-right text-xs text-text-muted">{relativeTime(o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* COL 3 — Notes */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card">
            <h3 className="text-sm font-semibold text-text-main mb-1">Ghi chú nội bộ 🔒</h3>
            <p className="text-[10px] text-text-muted mb-3">Chỉ nhân viên thấy</p>

            {/* Add note */}
            <div className="mb-4">
              <textarea value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Nhập ghi chú về khách..."
                rows={3} onKeyDown={e => { if (e.ctrlKey && e.key === 'Enter') handleAddNote(); }}
                className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none resize-none" />
              <button disabled={!newNote.trim() || addingNote} onClick={handleAddNote} className="mt-1.5 w-full flex items-center justify-center gap-1.5 py-1.5 bg-primary/10 text-primary text-xs font-semibold rounded-lg hover:bg-primary/20 transition-colors cursor-pointer disabled:opacity-40">
                <Send size={11} /> {addingNote ? 'Đang thêm...' : 'Thêm ghi chú'}
              </button>
            </div>

            {/* Notes list */}
            <div className="space-y-3">
              {notes.length === 0 && <p className="text-[10px] text-text-muted text-center py-2">Chưa có ghi chú nào</p>}
              {notes.map(n => (
                <div key={n.id} className="p-3 bg-bg-app rounded-xl border border-border-muted/40 group">
                  <p className="text-sm text-text-main leading-relaxed">{n.content}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-full bg-border-muted flex items-center justify-center text-[7px] font-bold text-text-muted">{n.created_by_name?.charAt(0) || 'A'}</div>
                      <span className="text-[10px] text-text-muted truncate max-w-[80px]" title={n.created_by_name}>{n.created_by_name}</span>
                      <span className="text-[10px] text-text-muted shrink-0">· {relativeTime(n.created_at)}</span>
                    </div>
                    {user && (user.id === n.created_by || user.role === 'ADMIN') && (
                      <button onClick={() => handleDeleteNote(n.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-danger/10 transition-all cursor-pointer"><Trash2 size={10} className="text-danger/50" /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
