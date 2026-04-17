import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, FileSpreadsheet, Eye, MoreHorizontal, Pencil, Trash2, StickyNote, ChevronDown, ChevronUp, Users, Crown, AlertTriangle, Clock, Loader2 } from 'lucide-react';
import RankBadge from '../../components/ui/RankBadge';
import SourceBadge from '../../components/ui/SourceBadge';
import Modal from '../../components/ui/Modal';
import { formatVND, relativeTime } from '../../utils/format';
import { getCustomers, createCustomer, quickCreateCustomer, updateCustomer, deleteCustomer } from '../../services/customer.service.js';
import type { CustomerRank } from '../../types';

const rankFilters: (CustomerRank | 'all')[] = ['all', 'Kim cương', 'Vàng', 'Bạc', 'Đồng'];
const rankLabels: Record<string, string> = { all: 'Tất cả', 'Kim cương': '💎 Kim cương', 'Vàng': '👑 Vàng', 'Bạc': '🥈 Bạc', 'Đồng': '🥉 Đồng' };
const sourceFilters = ['all', 'Trực tiếp', 'Zalo', 'Facebook', 'Website'];
const defaultTags = [
  { id: 't1', name: 'VIP', color: '#F59E0B' },
  { id: 't2', name: 'Quen thuộc', color: '#C8E600' },
  { id: 't3', name: 'Mới', color: '#3B82F6' },
  { id: 't4', name: 'Tiềm năng', color: '#8B5CF6' },
  { id: 't5', name: 'Có nợ', color: '#EF4444' },
  { id: 't6', name: 'Bán buôn', color: '#06B6D4' },
];

export default function CustomersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [rankFilter, setRankFilter] = useState<CustomerRank | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [hasDebt, setHasDebt] = useState(false);
  const [inactiveDays, setInactiveDays] = useState<number | null>(null);
  const [quickModal, setQuickModal] = useState(false);
  const [fullModal, setFullModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [quickForm, setQuickForm] = useState({ full_name: '', phone: '', social_link: '', source: 'Trực tiếp' });

  // Full form state
  const [fullForm, setFullForm] = useState({ full_name: '', phone: '', email: '', birthday: '', gender: '', source: 'Trực tiếp', province: '', social_link: '', address: '', note: '' });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Live data
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editCustomer, setEditCustomer] = useState<any | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const filters: any = { limit: 100 };
      if (search.trim()) filters.search = search;
      if (rankFilter !== 'all') filters.rank = rankFilter;
      if (sourceFilter !== 'all') filters.source = sourceFilter;
      if (hasDebt) filters.has_debt = true;
      if (inactiveDays) filters.inactive_days = inactiveDays;
      const res = await getCustomers(filters);
      if (res.success) setCustomers(res.data || []);
    } catch (err) {
      console.error('Lỗi tải KH:', err);
    } finally {
      setLoading(false);
    }
  }, [search, rankFilter, sourceFilter, hasDebt, inactiveDays]);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  // Stats (from loaded data)
  const stats = useMemo(() => ({
    total: customers.length,
    premium: customers.filter((c: any) => c.rank === 'Kim cương' || c.rank === 'Vàng').length,
    withDebt: customers.filter((c: any) => (c.total_debt || 0) > 0).length,
    inactive30: customers.filter((c: any) => {
      if (!c.last_order_at) return true;
      return Date.now() - new Date(c.last_order_at).getTime() > 30 * 86400000;
    }).length,
  }), [customers]);

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!quickForm.full_name.trim()) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await quickCreateCustomer(quickForm);
      if (!res.success) { setSaveError(res.message || 'Lỗi'); return; }
      setQuickForm({ full_name: '', phone: '', social_link: '', source: 'Trực tiếp' });
      setQuickModal(false);
      loadCustomers();
    } catch (err: any) {
      setSaveError(err?.message || 'Lỗi');
    } finally {
      setSaving(false);
    }
  }

  async function handleFullAdd() {
    if (!fullForm.full_name.trim()) return;
    setSaving(true);
    setSaveError(null);
    try {
      const payload = { ...fullForm, tags: selectedTags };
      const res = editCustomer
        ? await updateCustomer(editCustomer.id, payload)
        : await createCustomer(payload);
      if (!res.success) { setSaveError(res.message || 'Lỗi khi lưu'); return; }
      setFullForm({ full_name: '', phone: '', email: '', birthday: '', gender: '', source: 'Trực tiếp', province: '', social_link: '', address: '', note: '' });
      setSelectedTags([]);
      setEditCustomer(null);
      setFullModal(false);
      loadCustomers();
    } catch (err: any) {
      console.error('Save customer error:', err);
      setSaveError(err?.message || 'Lỗi kết nối server');
    } finally {
      setSaving(false);
    }
  }

  function toggleTag(tagName: string) {
    setSelectedTags(prev => prev.includes(tagName) ? prev.filter(t => t !== tagName) : [...prev, tagName]);
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-text-main">Khách hàng</h1>
          <span className="px-2.5 py-0.5 bg-primary/15 text-primary text-xs font-bold rounded-full">{customers.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setSaveError(null); setQuickModal(true); }} className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-primary/40 text-primary text-xs font-semibold rounded-xl hover:bg-primary/10 transition-colors cursor-pointer">
            <UserPlus size={13} /> Thêm nhanh
          </button>
          <button onClick={() => { setSaveError(null); setFullModal(true); }} className="btn-primary flex items-center gap-1.5 !text-xs !py-2">
            <UserPlus size={13} /> Thêm đầy đủ
          </button>
          <button onClick={() => navigate('/import?tab=customers')} className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-primary/40 text-primary text-xs font-semibold rounded-xl hover:bg-primary/10 transition-colors cursor-pointer">
            <FileSpreadsheet size={13} /> Import
          </button>
          <button className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-text-main transition-colors cursor-pointer">
            <FileSpreadsheet size={13} /> Xuất Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card !py-3 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:w-auto">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tên, SĐT, email..."
              className="w-full pl-9 pr-3 py-2 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none transition-colors" />
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {rankFilters.map(r => (
              <button key={r} onClick={() => setRankFilter(r)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  rankFilter === r ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted hover:text-text-main'
                }`}>{rankLabels[r]}</button>
            ))}
          </div>
          <select value={sourceFilter} onChange={e => setSourceFilter(e.target.value)}
            className="bg-bg-app border border-border-muted rounded-lg px-2.5 py-1.5 text-xs text-text-muted focus:border-primary/50 focus:outline-none cursor-pointer">
            {sourceFilters.map(s => <option key={s} value={s}>{s === 'all' ? 'Nguồn: Tất cả' : s}</option>)}
          </select>
        </div>

        {/* Advanced filters */}
        <button onClick={() => setShowAdvanced(!showAdvanced)} className="flex items-center gap-1 text-[11px] text-text-muted hover:text-primary transition-colors cursor-pointer">
          {showAdvanced ? <ChevronUp size={12} /> : <ChevronDown size={12} />} Bộ lọc nâng cao
        </button>
        {showAdvanced && (
          <div className="flex flex-wrap items-center gap-3 pt-1 animate-fade-in">
            <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
              <input type="checkbox" checked={hasDebt} onChange={e => setHasDebt(e.target.checked)} className="rounded accent-primary" /> Có công nợ
            </label>
            <div className="flex items-center gap-1 text-xs text-text-muted">
              <span>Không mua:</span>
              {[30, 60, 90].map(d => (
                <button key={d} onClick={() => setInactiveDays(inactiveDays === d ? null : d)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                    inactiveDays === d ? 'bg-warning/20 text-warning border border-warning/30' : 'bg-bg-app border border-border-muted text-text-muted'
                  }`}>{d} ngày</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card !py-3 !px-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"><Users size={14} className="text-primary" /></div>
          <div><p className="text-[10px] text-text-muted font-medium">Tổng khách</p><p className="text-sm font-bold text-text-main">{stats.total}</p></div>
        </div>
        <div className="card !py-3 !px-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-rank-gold/10 flex items-center justify-center"><Crown size={14} className="text-rank-gold" /></div>
          <div><p className="text-[10px] text-text-muted font-medium">💎 + 👑</p><p className="text-sm font-bold text-text-main">{stats.premium}</p></div>
        </div>
        <div className="card !py-3 !px-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-danger/10 flex items-center justify-center"><AlertTriangle size={14} className="text-danger" /></div>
          <div><p className="text-[10px] text-text-muted font-medium">Có nợ</p><p className="text-sm font-bold text-warning">{stats.withDebt}</p></div>
        </div>
        <div className="card !py-3 !px-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-info/10 flex items-center justify-center"><Clock size={14} className="text-info" /></div>
          <div><p className="text-[10px] text-text-muted font-medium">Không mua 30d</p><p className="text-sm font-bold text-text-main">{stats.inactive30}</p></div>
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary" />
          <span className="ml-3 text-sm text-text-muted">Đang tải khách hàng...</span>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="card !p-0 overflow-hidden hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-muted/50">
                    <th className="text-left px-5 py-3 font-semibold text-text-muted">Khách hàng</th>
                    <th className="text-left px-3 py-3 font-semibold text-text-muted">Nguồn</th>
                    <th className="text-center px-3 py-3 font-semibold text-text-muted">Hạng</th>
                    <th className="text-center px-3 py-3 font-semibold text-text-muted">Đơn</th>
                    <th className="text-right px-3 py-3 font-semibold text-text-muted">Tổng chi</th>
                    <th className="text-right px-3 py-3 font-semibold text-text-muted">Công nợ</th>
                    <th className="text-right px-3 py-3 font-semibold text-text-muted">Mua cuối</th>
                    <th className="text-center px-3 py-3 font-semibold text-text-muted w-20">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c: any) => {
                    const debt = c.total_debt || 0;
                    return (
                      <tr key={c.id} onClick={() => navigate(`/customers/${c.id}`)} className="border-b border-border-muted/30 hover:bg-bg-app/50 transition-colors cursor-pointer">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                              c.rank === 'Kim cương' ? 'bg-rank-diamond/20 text-rank-diamond' :
                              c.rank === 'Vàng' ? 'bg-rank-gold/20 text-rank-gold' : 'bg-border-muted text-text-muted'
                            }`}>{c.full_name?.charAt(0)}</div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-text-main truncate">{c.full_name}</p>
                              <p className="text-[10px] text-text-muted font-mono">{c.phone || '—'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3"><SourceBadge source={c.source} /></td>
                        <td className="px-3 py-3 text-center"><RankBadge rank={c.rank} size="sm" /></td>
                        <td className="px-3 py-3 text-center text-text-muted">{c.order_count || 0}</td>
                        <td className="px-3 py-3 text-right font-bold text-text-main">{formatVND(c.total_spent || 0)}</td>
                        <td className="px-3 py-3 text-right">{debt > 0 ? <span className="font-bold text-warning">{formatVND(debt)}</span> : <span className="text-text-muted/40">—</span>}</td>
                        <td className="px-3 py-3 text-right text-xs text-text-muted">{c.last_order_at ? relativeTime(c.last_order_at) : <span className="text-text-muted/40">Chưa mua</span>}</td>
                        <td className="px-3 py-3 text-center" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1 relative">
                            <button onClick={() => navigate(`/customers/${c.id}`)} className="p-1.5 rounded-lg hover:bg-bg-app transition-colors cursor-pointer"><Eye size={13} className="text-text-muted" /></button>
                            <div className="relative">
                              <button onClick={() => setMenuOpen(menuOpen === c.id ? null : c.id)} className="p-1.5 rounded-lg hover:bg-bg-app transition-colors cursor-pointer"><MoreHorizontal size={13} className="text-text-muted" /></button>
                              {menuOpen === c.id && (
                                <div className="absolute right-0 top-full mt-1 bg-bg-card border border-border-muted rounded-xl shadow-xl z-20 py-1 w-40">
                                  <button onClick={() => { setMenuOpen(null); setEditCustomer(c); setFullForm({ full_name: c.full_name || '', phone: c.phone || '', email: c.email || '', birthday: c.birthday || '', gender: c.gender || '', source: c.source || 'Trực tiếp', province: c.province || '', social_link: c.social_link || '', address: c.address || '', note: c.note || '' }); setFullModal(true); }} className="flex items-center gap-2 px-3 py-2 text-xs text-text-muted hover:bg-bg-app w-full cursor-pointer"><Pencil size={11} /> Chỉnh sửa</button>
                                  <button className="flex items-center gap-2 px-3 py-2 text-xs text-text-muted hover:bg-bg-app w-full cursor-pointer"><StickyNote size={11} /> Thêm ghi chú</button>
                                  <button onClick={async () => { if (!confirm('Xoá khách hàng này?')) return; setMenuOpen(null); const r = await deleteCustomer(c.id); if (r.success) loadCustomers(); else alert(r.message); }} className="flex items-center gap-2 px-3 py-2 text-xs text-danger hover:bg-bg-app w-full cursor-pointer"><Trash2 size={11} /> Xoá</button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {customers.length === 0 && (
              <div className="text-center py-10"><p className="text-2xl mb-1">👤</p><p className="text-sm text-text-muted">Không tìm thấy khách hàng</p></div>
            )}
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {customers.map((c: any) => {
              const debt = c.total_debt || 0;
              return (
                <div key={c.id} onClick={() => navigate(`/customers/${c.id}`)} className="card cursor-pointer hover:border-primary/30 transition-colors !p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                      c.rank === 'Kim cương' ? 'bg-rank-diamond/20 text-rank-diamond' : c.rank === 'Vàng' ? 'bg-rank-gold/20 text-rank-gold' : 'bg-border-muted text-text-muted'
                    }`}>{c.full_name?.charAt(0)}</div>
                    <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-text-main truncate">{c.full_name}</p><p className="text-[10px] text-text-muted font-mono">{c.phone || '—'}</p></div>
                    <RankBadge rank={c.rank} size="sm" />
                  </div>
                  <div className="flex items-center gap-2 mb-2"><SourceBadge source={c.source} /></div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-primary">{formatVND(c.total_spent || 0)}</span>
                    {debt > 0 && <span className="text-xs font-bold text-warning">Nợ: {formatVND(debt)}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Quick Add Modal */}
      <Modal open={quickModal} onClose={() => setQuickModal(false)} title="Thêm khách nhanh ⚡" maxWidth="max-w-lg">
        <p className="text-xs text-text-muted mb-4">Chỉ cần tên và SĐT — xong trong 5 giây</p>
        <form onSubmit={handleQuickAdd} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Họ và tên <span className="text-danger">*</span></label>
            <input autoFocus value={quickForm.full_name} onChange={e => setQuickForm({ ...quickForm, full_name: e.target.value })} placeholder="Nguyễn Văn A"
              className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2.5 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Số điện thoại</label>
            <input value={quickForm.phone} onChange={e => setQuickForm({ ...quickForm, phone: e.target.value })} placeholder="0909 123 456"
              className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2.5 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Nguồn</label>
            <div className="flex gap-2">
              {['Trực tiếp', 'Zalo', 'Facebook', 'Website'].map(s => (
                <button key={s} type="button" onClick={() => setQuickForm({ ...quickForm, source: s })}
                  className={`flex-1 py-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    quickForm.source === s ? 'bg-primary text-black border-primary' : 'bg-bg-app text-text-muted border-border-muted'
                  }`}>{s === 'Trực tiếp' ? '🏪' : s === 'Zalo' ? '💬' : s === 'Facebook' ? '📘' : '🌐'} {s}</button>
              ))}
            </div>
          </div>
          {(quickForm.source === 'Zalo' || quickForm.source === 'Facebook') && (
            <div>
              <label className="text-xs font-semibold text-text-muted block mb-1">Link {quickForm.source}</label>
              <input value={quickForm.social_link} onChange={e => setQuickForm({ ...quickForm, social_link: e.target.value })} placeholder="https://..."
                className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2.5 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
            </div>
          )}
          {saveError && <p className="text-xs text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">❌ {saveError}</p>}
          <button type="submit" disabled={saving || !quickForm.full_name.trim()} className="w-full btn-primary !py-2.5 mt-2 flex items-center justify-center gap-2 disabled:opacity-40">
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Đang lưu...' : 'Thêm khách →'}
          </button>
        </form>
      </Modal>

      {/* Full Add/Edit Modal */}
      <Modal open={fullModal} onClose={() => { setFullModal(false); setEditCustomer(null); }} title={editCustomer ? `Chỉnh sửa: ${editCustomer.full_name}` : 'Thêm khách hàng'} maxWidth="max-w-4xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Họ và tên <span className="text-danger">*</span></label><input value={fullForm.full_name} onChange={e => setFullForm({ ...fullForm, full_name: e.target.value })} placeholder="Nguyễn Văn A" className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" /></div>
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Số điện thoại</label><input value={fullForm.phone} onChange={e => setFullForm({ ...fullForm, phone: e.target.value })} placeholder="0909 123 456" className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" /></div>
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Email</label><input value={fullForm.email} onChange={e => setFullForm({ ...fullForm, email: e.target.value })} type="email" placeholder="email@example.com" className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" /></div>
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Ngày sinh</label><input value={fullForm.birthday} onChange={e => setFullForm({ ...fullForm, birthday: e.target.value })} type="date" className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" /></div>
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Giới tính</label>
            <div className="flex gap-2">{['Nam', 'Nữ', 'Khác'].map(g => <button key={g} type="button" onClick={() => setFullForm({ ...fullForm, gender: g })} className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${fullForm.gender === g ? 'bg-primary text-black border-primary' : 'bg-bg-app border-border-muted text-text-muted'}`}>{g}</button>)}</div>
          </div>
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Nguồn</label><select value={fullForm.source} onChange={e => setFullForm({ ...fullForm, source: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none cursor-pointer"><option>Trực tiếp</option><option>Zalo</option><option>Facebook</option><option>Website</option></select></div>
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Tỉnh/Thành phố</label><input value={fullForm.province} onChange={e => setFullForm({ ...fullForm, province: e.target.value })} placeholder="TP.HCM" className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" /></div>
          <div><label className="text-xs font-semibold text-text-muted block mb-1">Link Zalo/FB</label><input value={fullForm.social_link} onChange={e => setFullForm({ ...fullForm, social_link: e.target.value })} placeholder="https://..." className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" /></div>
          <div className="sm:col-span-2"><label className="text-xs font-semibold text-text-muted block mb-1">Địa chỉ</label><textarea value={fullForm.address} onChange={e => setFullForm({ ...fullForm, address: e.target.value })} placeholder="Địa chỉ đầy đủ..." rows={2} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none resize-none" /></div>
          <div className="sm:col-span-2"><label className="text-xs font-semibold text-text-muted block mb-1">Ghi chú</label><textarea value={fullForm.note} onChange={e => setFullForm({ ...fullForm, note: e.target.value })} placeholder="Ghi chú..." rows={2} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none resize-none" /></div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-text-muted block mb-2">Tags</label>
            <div className="flex flex-wrap gap-2">{defaultTags.map(t => {
              const selected = selectedTags.includes(t.name);
              return <button key={t.id} type="button" onClick={() => toggleTag(t.name)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer transition-all ${selected ? 'ring-2 ring-offset-1 ring-offset-transparent scale-105' : 'opacity-60 hover:opacity-100'}`}
                style={{ backgroundColor: selected ? t.color + '30' : t.color + '10', color: t.color, borderColor: t.color + (selected ? '80' : '30') }}>{selected ? '✓ ' : ''}{t.name}</button>;
            })}</div>
          </div>
        </div>
        {saveError && <p className="text-xs text-red-400 bg-red-500/10 px-3 py-2 rounded-lg mt-3">❌ {saveError}</p>}
        <div className="flex gap-3 pt-4 mt-4 border-t border-border-muted/50">
          <button onClick={() => setFullModal(false)} disabled={saving} className="flex-1 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-muted cursor-pointer disabled:opacity-50">Huỷ</button>
          <button onClick={handleFullAdd} disabled={saving || !fullForm.full_name.trim()} className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-40">
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Đang lưu...' : editCustomer ? 'Cập nhật' : 'Lưu khách hàng'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
