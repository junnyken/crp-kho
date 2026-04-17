import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CreditCard, AlertTriangle, Clock, Search,
  Plus, MessageCircle, CheckCircle2, Eye, Loader2,
  DollarSign, Copy, X, ExternalLink,
} from 'lucide-react';
import { formatVND, relativeTime } from '../../utils/format';
import { getDebtOverview, getDebtList, recordDebtPayment } from '../../services/debt.service.js';
import { getCustomers } from '../../services/customer.service.js';

// ─── Status badge ─────────────────────────────────────────

function DebtStatusBadge({ status, info }: { status: string; info: string }) {
  const map: Record<string, { color: string; label: string; dot: string }> = {
    overdue: { color: 'bg-red-500/10 text-red-400 border-red-500/20', label: '🔴 Quá hạn', dot: 'bg-red-500 animate-pulse' },
    upcoming: { color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', label: '🟡 Sắp đến hạn', dot: 'bg-amber-500' },
    partial: { color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', label: '🔵 Trả một phần', dot: 'bg-blue-500' },
    unpaid: { color: 'bg-border-muted/50 text-text-muted border-border-muted', label: '⚪ Chưa TT', dot: 'bg-text-muted' },
    paid: { color: 'bg-green-500/10 text-green-400 border-green-500/20', label: '✅ Đã TT', dot: 'bg-green-500' },
  };
  const s = map[status] || map.unpaid;
  return (
    <div className="space-y-0.5">
      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${s.color}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
        {s.label}
      </span>
      {info && <p className="text-[9px] text-text-muted">{info}</p>}
    </div>
  );
}

// ─── Mark Paid Modal ──────────────────────────────────────

function MarkPaidModal({ order, onClose, onSuccess }: { order: any; onClose: () => void; onSuccess: () => void }) {
  const maxAmount = order.debtAmount || 0;
  const [amount, setAmount] = useState(maxAmount);
  const [method, setMethod] = useState('Tiền mặt');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (amount <= 0) return setError('Số tiền phải > 0');
    if (amount > maxAmount) return setError(`Tối đa: ${formatVND(maxAmount)}`);
    setLoading(true);
    setError('');
    const res = await recordDebtPayment(order.id, amount, method, note || null);
    if (res.success) { onSuccess(); onClose(); }
    else setError(res.message || 'Lỗi');
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-bg-card border border-border-muted rounded-2xl w-full max-w-md p-5 space-y-4 animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-text-main">✅ Thu tiền công nợ</h3>
          <button onClick={onClose} className="p-1 text-text-muted hover:text-text-main cursor-pointer"><X size={16} /></button>
        </div>
        <div className="p-3 bg-bg-app rounded-xl text-xs space-y-1">
          <p className="text-text-muted">Khách: <span className="text-text-main font-semibold">{order.customers?.full_name || 'Khách vãng lai'}</span></p>
          <p className="text-text-muted">Đơn: <span className="text-text-main font-mono">{order.code || order.id?.substring(0, 8)}</span></p>
          <p className="text-text-muted">Còn nợ: <span className="text-red-400 font-bold">{formatVND(maxAmount)}</span></p>
        </div>
        <div>
          <label className="text-[10px] text-text-muted font-semibold block mb-1">Số tiền thu *</label>
          <input type="number" value={amount || ''} onChange={e => setAmount(Number(e.target.value))} max={maxAmount} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main focus:outline-none focus:border-primary/50" />
          {amount < maxAmount && amount > 0 && <p className="text-[10px] text-amber-400 mt-1">⚠ Thanh toán 1 phần — còn nợ: {formatVND(maxAmount - amount)}</p>}
        </div>
        <div>
          <label className="text-[10px] text-text-muted font-semibold block mb-1">Hình thức</label>
          <div className="flex gap-2">
            {['Tiền mặt', 'Chuyển khoản', 'MoMo'].map(m => (
              <button key={m} onClick={() => setMethod(m)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${method === m ? 'bg-primary text-black' : 'bg-bg-app border border-border-muted text-text-muted'}`}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[10px] text-text-muted font-semibold block mb-1">Ghi chú</label>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-xs text-text-main resize-none focus:outline-none focus:border-primary/50" placeholder="Ghi chú..." />
        </div>
        {error && <p className="text-xs text-red-400">❌ {error}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-sm font-semibold rounded-xl cursor-pointer">Hủy</button>
          <button onClick={handleSubmit} disabled={loading}
            className="flex-1 btn-primary flex items-center justify-center gap-1.5 disabled:opacity-50">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            {loading ? 'Đang xử lý...' : 'Xác nhận thu'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Zalo Reminder Sheet ──────────────────────────────────

function ZaloSheet({ order, onClose }: { order: any; onClose: () => void }) {
  const name = order.customers?.full_name || 'Anh/Chị';
  const amount = formatVND(order.debtAmount);
  const dueDate = order.due_date ? new Date(order.due_date).toLocaleDateString('vi-VN') : 'Chưa xác định';

  const msg = `Xin chào ${name} 😊\nBên mình xin nhắc khoản thanh toán:\n💰 Số tiền: ${amount}\n📅 Hạn TT: ${dueDate}\nMong anh/chị sắp xếp thanh toán sớm ạ.\nCảm ơn anh/chị! 🙏`;

  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-bg-card border border-border-muted rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 space-y-4 animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-text-main">💬 Nhắc nợ qua Zalo</h3>
          <button onClick={onClose} className="p-1 text-text-muted hover:text-text-main cursor-pointer"><X size={16} /></button>
        </div>
        <div className="p-3 bg-bg-app rounded-xl">
          <pre className="text-xs text-text-main whitespace-pre-wrap leading-relaxed font-sans">{msg}</pre>
        </div>
        <div className="flex gap-2">
          <button onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-bg-app border border-border-muted rounded-xl text-xs font-semibold text-text-muted hover:text-primary transition-colors cursor-pointer">
            <Copy size={13} /> {copied ? '✅ Đã copy!' : '📋 Copy tin nhắn'}
          </button>
          <a href="https://zalo.me" target="_blank" rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs font-semibold text-blue-400 hover:bg-blue-500/20 transition-colors">
            <ExternalLink size={13} /> 📱 Mở Zalo
          </a>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════

export default function DebtListPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);
  const [debts, setDebts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [payOrder, setPayOrder] = useState<any>(null);
  const [zaloOrder, setZaloOrder] = useState<any>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [ov, dl] = await Promise.all([
      getDebtOverview(),
      getDebtList({ search, status: statusFilter }),
    ]);
    if (ov.success) setOverview(ov.data);
    if (dl.success) setDebts(dl.data || []);
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  const STATUS_FILTERS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'overdue', label: '🔴 Quá hạn' },
    { key: 'upcoming', label: '🟡 Sắp đến hạn' },
    { key: 'unpaid', label: '⚪ Chưa TT' },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-text-main">💳 Quản lý công nợ</h1>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 size={28} className="animate-spin text-primary" /><span className="ml-3 text-sm text-text-muted">Đang tải...</span></div>
      ) : (
        <>
          {/* Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card !py-4 flex items-center gap-3 border-l-4 !border-l-primary">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><CreditCard size={16} className="text-primary" /></div>
              <div>
                <p className="text-[10px] text-text-muted font-semibold">💳 Tổng nợ</p>
                <p className="text-xl font-bold text-text-main">{formatVND(overview?.totalDebt || 0)}</p>
                <p className="text-[10px] text-text-muted">{overview?.totalCustomerCount || 0} khách hàng</p>
              </div>
            </div>
            <div className={`card !py-4 flex items-center gap-3 ${(overview?.overdueDebt || 0) > 0 ? 'border-l-4 !border-l-red-500' : ''}`}>
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center"><AlertTriangle size={16} className="text-red-400" /></div>
              <div>
                <p className="text-[10px] text-text-muted font-semibold">⚠️ Quá hạn</p>
                <p className="text-xl font-bold text-red-400">{formatVND(overview?.overdueDebt || 0)}</p>
                <p className="text-[10px] text-text-muted">{overview?.overdueCustomerCount || 0} khách hàng</p>
              </div>
              {(overview?.overdueDebt || 0) > 0 && <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse ml-auto" />}
            </div>
            <div className={`card !py-4 flex items-center gap-3 ${(overview?.upcomingDebt || 0) > 0 ? 'border-l-4 !border-l-amber-500' : ''}`}>
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center"><Clock size={16} className="text-amber-400" /></div>
              <div>
                <p className="text-[10px] text-text-muted font-semibold">📅 Sắp đến hạn</p>
                <p className="text-xl font-bold text-amber-400">{formatVND(overview?.upcomingDebt || 0)}</p>
                <p className="text-[10px] text-text-muted">{overview?.upcomingCustomerCount || 0} khách hàng</p>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm khách hàng, SĐT, mã đơn..."
                className="w-full pl-9 pr-3 py-2 bg-bg-card border border-border-muted rounded-xl text-xs text-text-main focus:outline-none focus:border-primary/50" />
            </div>
            <div className="flex gap-1.5">
              {STATUS_FILTERS.map(f => (
                <button key={f.key} onClick={() => setStatusFilter(f.key)}
                  className={`px-2.5 py-1.5 text-[10px] font-semibold rounded-lg transition-all cursor-pointer ${statusFilter === f.key ? 'bg-primary text-black' : 'bg-bg-card border border-border-muted text-text-muted hover:text-text-main'}`}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Debt Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-border-muted/50">
                  <th className="text-left px-5 py-2.5 font-semibold text-text-muted">Khách hàng</th>
                  <th className="text-left px-3 py-2.5 font-semibold text-text-muted">SĐT</th>
                  <th className="text-right px-3 py-2.5 font-semibold text-text-muted">Số nợ</th>
                  <th className="text-left px-3 py-2.5 font-semibold text-text-muted">Đơn hàng</th>
                  <th className="text-left px-3 py-2.5 font-semibold text-text-muted hidden md:table-cell">Ngày tạo</th>
                  <th className="text-center px-3 py-2.5 font-semibold text-text-muted">Trạng thái</th>
                  <th className="text-center px-5 py-2.5 font-semibold text-text-muted">Thao tác</th>
                </tr></thead>
                <tbody>
                  {debts.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-10"><p className="text-2xl mb-1">🎉</p><p className="text-sm text-text-muted">Không có công nợ — tuyệt vời!</p></td></tr>
                  ) : debts.map(d => (
                    <tr key={d.id} className={`border-b border-border-muted/20 hover:bg-bg-app/50 transition-colors ${d.debtStatus === 'overdue' ? 'bg-red-500/[0.03]' : d.debtStatus === 'upcoming' ? 'bg-amber-500/[0.03]' : ''}`}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-border-muted flex items-center justify-center text-[10px] font-bold text-text-muted">
                            {d.customers?.full_name?.charAt(0) || '?'}
                          </div>
                          <span className="text-sm font-medium text-text-main">{d.customers?.full_name || 'Khách vãng lai'}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-text-muted">{d.customers?.phone || '—'}</td>
                      <td className="px-3 py-3 text-right font-bold text-red-400">{formatVND(d.debtAmount)}</td>
                      <td className="px-3 py-3 font-mono text-text-muted">{d.code || d.id?.substring(0, 8)}</td>
                      <td className="px-3 py-3 text-text-muted hidden md:table-cell">{relativeTime(d.created_at)}</td>
                      <td className="px-3 py-3 text-center"><DebtStatusBadge status={d.debtStatus} info={d.daysInfo} /></td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => setZaloOrder(d)} className="p-1.5 rounded-lg hover:bg-blue-500/10 transition-colors cursor-pointer" title="Nhắc nợ">
                            <MessageCircle size={13} className="text-blue-400" />
                          </button>
                          <button onClick={() => setPayOrder(d)} className="p-1.5 rounded-lg hover:bg-green-500/10 transition-colors cursor-pointer" title="Thu tiền">
                            <DollarSign size={13} className="text-green-400" />
                          </button>
                          <button onClick={() => navigate(`/orders/${d.id}`)} className="p-1.5 rounded-lg hover:bg-bg-app transition-colors cursor-pointer" title="Chi tiết">
                            <Eye size={13} className="text-text-muted" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modals */}
      {payOrder && <MarkPaidModal order={payOrder} onClose={() => setPayOrder(null)} onSuccess={loadData} />}
      {zaloOrder && <ZaloSheet order={zaloOrder} onClose={() => setZaloOrder(null)} />}
    </div>
  );
}
