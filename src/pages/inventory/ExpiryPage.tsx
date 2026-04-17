import { useState, useEffect } from 'react';
import supabase from '../../lib/supabaseClient';
import { CalendarDays, AlertTriangle, AlertCircle, CheckCircle2, Plus, X, Package, Trash2 } from 'lucide-react';
import { formatVND, formatDateShort } from '../../utils/format';

interface BatchFormData {
  product_id: string;
  batch_code: string;
  quantity: number;
  cost_price: number;
  manufactured_at: string;
  expired_at: string;
}

export default function ExpiryPage() {
  const [batches, setBatches] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'expired' | '7days' | '30days'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [stats, setStats] = useState({ expired: 0, warning7: 0, warning30: 0, safe: 0 });

  // Form state
  const [form, setForm] = useState<BatchFormData>({
    product_id: '', batch_code: '', quantity: 0, cost_price: 0,
    manufactured_at: '', expired_at: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchBatches();
    fetchProducts();
  }, [filter]);

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('id, name, sku').eq('is_active', true).order('name');
    setProducts(data || []);
  };

  const fetchBatches = async () => {
    setLoading(true);
    // Always fetch all for stats
    const { data: allData } = await supabase
      .from('product_batches')
      .select('*, products(name, sku, unit)')
      .neq('status', 'consumed')
      .order('expired_at', { ascending: true });

    const all = allData || [];
    const now = new Date();

    // Calculate stats
    let expired = 0, warning7 = 0, warning30 = 0, safe = 0;
    all.forEach(b => {
      const days = (new Date(b.expired_at).getTime() - now.getTime()) / 86400000;
      if (days < 0) expired++;
      else if (days <= 7) warning7++;
      else if (days <= 30) warning30++;
      else safe++;
    });
    setStats({ expired, warning7, warning30, safe });

    // Apply filter
    let filtered = all;
    if (filter === 'expired') {
      filtered = all.filter(b => new Date(b.expired_at) < now);
    } else if (filter === '7days') {
      const d7 = new Date(now); d7.setDate(d7.getDate() + 7);
      filtered = all.filter(b => new Date(b.expired_at) <= d7);
    } else if (filter === '30days') {
      const d30 = new Date(now); d30.setDate(d30.getDate() + 30);
      filtered = all.filter(b => new Date(b.expired_at) <= d30);
    }

    setBatches(filtered);
    setLoading(false);
  };

  const getStatusColor = (dateStr: string) => {
    const days = (new Date(dateStr).getTime() - new Date().getTime()) / 86400000;
    if (days < 0) return 'bg-red-500/10 text-red-400 border-red-500/20';
    if (days <= 7) return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
    if (days <= 30) return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
    return 'bg-green-500/10 text-green-400 border-green-500/20';
  };

  const getStatusText = (dateStr: string) => {
    const days = Math.ceil((new Date(dateStr).getTime() - new Date().getTime()) / 86400000);
    if (days < 0) return `Hết hạn ${Math.abs(days)} ngày`;
    if (days === 0) return 'Hết hạn hôm nay!';
    return `Còn ${days} ngày`;
  };

  const getRowBg = (dateStr: string) => {
    const days = (new Date(dateStr).getTime() - new Date().getTime()) / 86400000;
    if (days < 0) return 'bg-red-500/5';
    if (days <= 7) return 'bg-orange-500/5';
    if (days <= 30) return 'bg-yellow-500/5';
    return '';
  };

  const handleAddBatch = async () => {
    if (!form.product_id || !form.expired_at || form.quantity <= 0) return;
    setSubmitting(true);
    const { error } = await supabase.from('product_batches').insert({
      product_id: form.product_id,
      batch_code: form.batch_code || null,
      quantity: form.quantity,
      cost_price: form.cost_price || null,
      manufactured_at: form.manufactured_at || null,
      expired_at: form.expired_at,
      status: 'active',
    });
    if (!error) {
      setShowAddModal(false);
      setForm({ product_id: '', batch_code: '', quantity: 0, cost_price: 0, manufactured_at: '', expired_at: '' });
      fetchBatches();

      // Check if expiry is soon and send Telegram alert
      const daysLeft = Math.ceil((new Date(form.expired_at).getTime() - Date.now()) / 86400000);
      if (daysLeft <= 30) {
        const product = products.find(p => p.id === form.product_id);
        try {
          const { sendTelegramAlert } = await import('../../services/telegram.service');
          sendTelegramAlert(
            `⚠️ *Cảnh báo HSD khi nhập lô mới*\n\n📦 Sản phẩm: *${product?.name || 'N/A'}*\n🔢 Số lượng: ${form.quantity}\n📅 HSD: ${form.expired_at}\n⏰ Còn lại: *${daysLeft} ngày*\n\n_Lô hàng này sắp hết hạn, hãy ưu tiên bán trước!_`
          );
        } catch (e) { console.error('Telegram alert failed:', e); }
      }
    }
    setSubmitting(false);
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm('Xoá lô hàng này?')) return;
    await supabase.from('product_batches').delete().eq('id', batchId);
    fetchBatches();
  };

  const handleMarkConsumed = async (batchId: string) => {
    await supabase.from('product_batches').update({ status: 'consumed' }).eq('id', batchId);
    fetchBatches();
  };

  const [sendingTelegram, setSendingTelegram] = useState(false);

  const handleSendTelegramReport = async () => {
    setSendingTelegram(true);
    try {
      const { sendDailyExpiryReport } = await import('../../services/telegram.service');
      await sendDailyExpiryReport(supabase);
      alert('✅ Đã gửi báo cáo HSD qua Telegram!');
    } catch (e) {
      alert('❌ Lỗi gửi Telegram: ' + (e as any)?.message);
    }
    setSendingTelegram(false);
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <CalendarDays className="text-primary" /> Quản lý Hạn sử dụng
        </h1>
        <div className="flex gap-2">
          <button onClick={handleSendTelegramReport} disabled={sendingTelegram} className="px-4 py-2 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-xl text-sm font-semibold hover:bg-blue-500/20 transition-colors disabled:opacity-50 flex items-center gap-2">
            📲 {sendingTelegram ? 'Đang gửi...' : 'Gửi Telegram'}
          </button>
          <button onClick={() => setShowAddModal(true)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Thêm lô hàng
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card flex items-center gap-3 cursor-pointer hover:border-red-500/30 transition-colors" onClick={() => setFilter('expired')}>
          <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center">
            <AlertTriangle size={20} className="text-red-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-red-400">{stats.expired}</p>
            <p className="text-xs text-text-muted">Đã hết hạn</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 cursor-pointer hover:border-orange-500/30 transition-colors" onClick={() => setFilter('7days')}>
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 flex items-center justify-center">
            <AlertCircle size={20} className="text-orange-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-orange-400">{stats.warning7}</p>
            <p className="text-xs text-text-muted">Dưới 7 ngày</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 cursor-pointer hover:border-yellow-500/30 transition-colors" onClick={() => setFilter('30days')}>
          <div className="w-10 h-10 rounded-xl bg-yellow-500/15 flex items-center justify-center">
            <CalendarDays size={20} className="text-yellow-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-yellow-400">{stats.warning30}</p>
            <p className="text-xs text-text-muted">Dưới 30 ngày</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 cursor-pointer hover:border-green-500/30 transition-colors" onClick={() => setFilter('all')}>
          <div className="w-10 h-10 rounded-xl bg-green-500/15 flex items-center justify-center">
            <CheckCircle2 size={20} className="text-green-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-green-400">{stats.safe}</p>
            <p className="text-xs text-text-muted">Còn an toàn</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 bg-bg-card p-1 rounded-xl border border-border-muted w-fit">
        {([
          { id: 'all', label: 'Tất cả' },
          { id: 'expired', label: '🔴 Đã hết hạn' },
          { id: '7days', label: '🟠 < 7 ngày' },
          { id: '30days', label: '🟡 < 30 ngày' }
        ] as const).map(f => (
          <button 
            key={f.id} 
            onClick={() => setFilter(f.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${filter === f.id ? 'bg-primary text-black' : 'text-text-muted hover:text-white'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Data Table */}
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-text-muted bg-bg-sidebar/50 border-b border-border-muted uppercase">
            <tr>
              <th className="px-4 py-3">Sản phẩm</th>
              <th className="px-4 py-3">Lô</th>
              <th className="px-4 py-3">Tồn lô</th>
              <th className="px-4 py-3">Ngày SX</th>
              <th className="px-4 py-3">Hạn sử dụng</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-muted">
            {batches.map(b => (
              <tr key={b.id} className={`hover:bg-bg-sidebar/30 transition-colors ${getRowBg(b.expired_at)}`}>
                <td className="px-4 py-3">
                  <span className="font-semibold">{b.products?.name}</span>
                  <span className="text-xs text-text-muted block">{b.products?.sku}</span>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{b.batch_code || '—'}</td>
                <td className="px-4 py-3 font-bold">{b.quantity} {b.products?.unit}</td>
                <td className="px-4 py-3 text-text-muted">{b.manufactured_at ? formatDateShort(b.manufactured_at) : '—'}</td>
                <td className="px-4 py-3 font-semibold">{formatDateShort(b.expired_at)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 text-xs font-bold rounded-lg border flex w-fit items-center gap-1 ${getStatusColor(b.expired_at)}`}>
                    {getStatusText(b.expired_at).includes('Hết hạn') ? <AlertTriangle size={12}/> : <AlertCircle size={12}/>}
                    {getStatusText(b.expired_at)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => handleMarkConsumed(b.id)} title="Đã bán/xuất kho" className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-lg hover:bg-primary/20 transition-colors">
                      Đã bán
                    </button>
                    <button onClick={() => handleDeleteBatch(b.id)} title="Xoá lô" className="p-1.5 text-text-muted hover:text-danger transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {batches.length === 0 && !loading && (
              <tr>
                <td colSpan={7} className="py-12 text-center">
                  <Package size={48} className="mx-auto mb-3 text-border-muted" />
                  <p className="text-text-muted font-medium">Không có lô hàng nào cần theo dõi</p>
                  <p className="text-xs text-text-muted mt-1">Bấm "Thêm lô hàng" để bắt đầu quản lý hạn sử dụng</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Batch Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-bg-card border border-border-muted rounded-2xl w-full max-w-lg p-6 space-y-4 animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">📦 Thêm Lô Hàng Mới</h3>
              <button onClick={() => setShowAddModal(false)} className="text-text-muted hover:text-white"><X size={20} /></button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Sản phẩm *</label>
                <select value={form.product_id} onChange={e => setForm({...form, product_id: e.target.value})} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main">
                  <option value="">Chọn sản phẩm...</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Mã lô</label>
                  <input value={form.batch_code} onChange={e => setForm({...form, batch_code: e.target.value})} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main" placeholder="VD: LOT-20260401" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Số lượng *</label>
                  <input type="number" value={form.quantity || ''} onChange={e => setForm({...form, quantity: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Giá nhập / SP</label>
                <input type="number" value={form.cost_price || ''} onChange={e => setForm({...form, cost_price: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Ngày sản xuất</label>
                  <input type="date" value={form.manufactured_at} onChange={e => setForm({...form, manufactured_at: e.target.value})} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Hạn sử dụng *</label>
                  <input type="date" value={form.expired_at} onChange={e => setForm({...form, expired_at: e.target.value})} className="w-full px-3 py-2 bg-bg-app border border-border-muted rounded-xl text-sm text-text-main" />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowAddModal(false)} className="flex-1 px-4 py-2 bg-bg-app border border-border-muted rounded-xl text-sm font-medium hover:bg-bg-card transition-colors">Hủy</button>
              <button onClick={handleAddBatch} disabled={submitting || !form.product_id || !form.expired_at || form.quantity <= 0} className="flex-1 btn-primary disabled:opacity-50">
                {submitting ? 'Đang lưu...' : 'Lưu lô hàng'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
