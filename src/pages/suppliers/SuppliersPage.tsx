import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Truck, Phone, Mail, CreditCard, Eye, Edit, Loader2 } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { formatVND, relativeTime } from '../../utils/format';
import { getSuppliers, createSupplier, updateSupplier } from '../../services/supplier.service.js';

interface SupplierItem {
  id: string;
  name: string;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  tax_code?: string | null;
  bank_account?: string | null;
  bank_name?: string | null;
  payment_terms?: string | null;
  note?: string | null;
  total_purchased?: number;
  import_count?: number;
  last_import_at?: string | null;
}

export default function SuppliersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editSupplier, setEditSupplier] = useState<SupplierItem | null>(null);
  const [formData, setFormData] = useState({ name: '', contact_name: '', phone: '', email: '', address: '', tax_code: '', bank_name: '', bank_account: '', payment_terms: '', note: '' });

  // Live data
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Load suppliers
  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSuppliers({ search: search || undefined, limit: 50 });
      if (res.success) setSuppliers(res.data || []);
    } catch (err) {
      console.error('Lỗi tải NCC:', err);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { loadSuppliers(); }, [loadSuppliers]);

  function openCreate() {
    setEditSupplier(null);
    setFormData({ name: '', contact_name: '', phone: '', email: '', address: '', tax_code: '', bank_name: '', bank_account: '', payment_terms: '', note: '' });
    setSaveError(null);
    setFormOpen(true);
  }

  function openEdit(s: SupplierItem) {
    setEditSupplier(s);
    setFormData({ name: s.name, contact_name: s.contact_name || '', phone: s.phone || '', email: s.email || '', address: s.address || '', tax_code: s.tax_code || '', bank_name: s.bank_name || '', bank_account: s.bank_account || '', payment_terms: s.payment_terms || '', note: s.note || '' });
    setSaveError(null);
    setFormOpen(true);
  }

  async function handleSave() {
    if (!formData.name.trim()) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = editSupplier
        ? await updateSupplier(editSupplier.id, formData)
        : await createSupplier(formData);

      if (!res.success) {
        setSaveError(res.message || 'Lỗi khi lưu');
        return;
      }
      setFormOpen(false);
      loadSuppliers();
    } catch (err: any) {
      setSaveError(err?.message || 'Lỗi không xác định');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-main">Nhà cung cấp <span className="ml-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">{suppliers.length}</span></h1>
        </div>
        <div className="flex-1" />
        <button onClick={openCreate} className="btn-primary flex items-center gap-1.5 !text-xs !py-2 shrink-0"><Plus size={13} /> Thêm NCC</button>
      </div>

      <div className="relative max-w-md">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm NCC, người liên hệ, SĐT..."
          className="w-full pl-9 pr-3 py-2 bg-bg-card border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary" />
          <span className="ml-3 text-sm text-text-muted">Đang tải NCC...</span>
        </div>
      ) : suppliers.length === 0 ? <EmptyState icon={Truck} title="Không có nhà cung cấp" /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
          {suppliers.map(s => (
            <div key={s.id} className="card hover:border-primary/30 transition-all group">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><Truck size={18} className="text-primary" /></div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-text-main truncate">{s.name}</h3>
                  {s.contact_name && <p className="text-xs text-text-muted mt-0.5">{s.contact_name}</p>}
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-xs text-text-muted">
                {s.phone && <p className="flex items-center gap-2"><Phone size={11} /> {s.phone}</p>}
                {s.email && <p className="flex items-center gap-2"><Mail size={11} /> {s.email}</p>}
                {(s.bank_account && s.bank_name) && <p className="flex items-center gap-2"><CreditCard size={11} /> {s.bank_account} — {s.bank_name}</p>}
              </div>

              <div className="mt-3 pt-3 border-t border-border-muted/50 space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-text-muted">Đã nhập:</span><span className="font-bold text-primary">{formatVND(s.total_purchased || 0)}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Số lần:</span><span className="text-text-main font-semibold">{s.import_count || 0} lần nhập</span></div>
                {s.last_import_at && <div className="flex justify-between"><span className="text-text-muted">Gần nhất:</span><span className="text-text-main text-[10px]">{relativeTime(s.last_import_at)}</span></div>}
              </div>

              {s.payment_terms && (
                <div className="mt-2 pt-2 border-t border-border-muted/50">
                  <p className="text-[10px] text-text-muted">Điều khoản: <span className="text-text-main font-semibold">{s.payment_terms}</span></p>
                </div>
              )}

              <div className="mt-3 pt-2 border-t border-border-muted/50 flex gap-2">
                <button onClick={() => navigate(`/suppliers/${s.id}`)} className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-bg-app border border-border-muted rounded-lg text-[10px] font-semibold text-text-muted hover:text-primary hover:border-primary/30 cursor-pointer transition-colors"><Eye size={10} /> Xem</button>
                <button onClick={() => openEdit(s)} className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-bg-app border border-border-muted rounded-lg text-[10px] font-semibold text-text-muted hover:text-primary hover:border-primary/30 cursor-pointer transition-colors"><Edit size={10} /> Sửa</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Supplier Form Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editSupplier ? `Chỉnh sửa: ${editSupplier.name}` : 'Thêm nhà cung cấp'} maxWidth="max-w-4xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Tên NCC <span className="text-danger">*</span></label>
            <input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Người liên hệ</label>
            <input value={formData.contact_name} onChange={e => setFormData({ ...formData, contact_name: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Số điện thoại</label>
            <input value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Email</label>
            <input value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-text-muted block mb-1">Địa chỉ</label>
            <textarea value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} rows={2} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none resize-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Mã số thuế</label>
            <input value={formData.tax_code} onChange={e => setFormData({ ...formData, tax_code: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Điều khoản thanh toán</label>
            <input value={formData.payment_terms} onChange={e => setFormData({ ...formData, payment_terms: e.target.value })} placeholder="VD: Net 30, COD..." className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Tên ngân hàng</label>
            <input value={formData.bank_name} onChange={e => setFormData({ ...formData, bank_name: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-muted block mb-1">Số tài khoản</label>
            <input value={formData.bank_account} onChange={e => setFormData({ ...formData, bank_account: e.target.value })} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-text-muted block mb-1">Ghi chú</label>
            <textarea value={formData.note} onChange={e => setFormData({ ...formData, note: e.target.value })} rows={2} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none resize-none" />
          </div>
        </div>
        {saveError && (
          <div className="mt-3 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-xs font-medium text-red-400">❌ {saveError}</p>
          </div>
        )}
        <div className="flex gap-2 mt-4">
          <button onClick={() => setFormOpen(false)} disabled={saving} className="flex-1 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm text-text-muted cursor-pointer disabled:opacity-50">Huỷ</button>
          <button onClick={handleSave} disabled={!formData.name.trim() || saving} className="flex-1 btn-primary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Đang lưu...' : editSupplier ? 'Cập nhật' : 'Lưu nhà cung cấp'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
