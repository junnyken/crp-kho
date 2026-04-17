import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, DollarSign, AlertTriangle, XCircle, Search, SlidersHorizontal, History, FileSpreadsheet, Plus, Minus, ClipboardList, Loader2 } from 'lucide-react';
import StatsCard from '../../components/ui/StatsCard';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { formatVND, formatCompact } from '../../utils/format';
import { getInventoryList, getInventoryOverview, createStockAdjustment } from '../../services/inventory.service.js';
import { getCategories } from '../../services/product.service.js';
import { exportInventoryToExcel } from '../../utils/exportExcel';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export default function InventoryPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [adjustModal, setAdjustModal] = useState<any | null>(null);
  const [adjustType, setAdjustType] = useState<'add' | 'subtract' | 'return' | 'damage'>('add');
  const [adjustQty, setAdjustQty] = useState(1);
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustSaving, setAdjustSaving] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  // Live data
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState({ totalSku: 0, totalValue: 0, lowStock: 0, outOfStock: 0 });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const filters: any = { limit: 200 };
      if (search.trim()) filters.search = search;
      if (catFilter !== 'all') filters.category_id = catFilter;
      if (stockFilter !== 'all') filters.stock_status = stockFilter;

      const [invRes, overRes, catRes] = await Promise.all([
        getInventoryList(filters),
        getInventoryOverview(),
        getCategories(),
      ]);

      if (invRes.success) setProducts(invRes.data || []);
      if (overRes.success) {
        const d: any = overRes.data || {};
        setOverview({
          totalSku: d.total_sku || 0,
          totalValue: d.total_stock_value || 0,
          lowStock: d.low_stock_count || 0,
          outOfStock: d.out_of_stock || 0,
        });
      }
      if (catRes.success && catRes.data?.length) setCategories(catRes.data);
    } catch (err) {
      console.error('Lỗi tải kho:', err);
    } finally {
      setLoading(false);
    }
  }, [search, catFilter, stockFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  const stockFilters: { key: StockFilter; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: 'in_stock', label: '✅ Còn hàng' },
    { key: 'low_stock', label: '⚠ Sắp hết' },
    { key: 'out_of_stock', label: '❌ Hết hàng' },
  ];

  function getStockColor(p: any) {
    if (p.current_stock === 0) return 'text-text-muted/40';
    if (p.current_stock <= p.min_stock) return 'text-danger';
    if (p.current_stock <= p.min_stock * 2) return 'text-warning';
    return 'text-success';
  }

  function getStockBar(p: any) {
    if (p.current_stock === 0) return 0;
    return Math.min((p.current_stock / (p.min_stock * 3)) * 100, 100);
  }

  function getRowBorder(p: any) {
    if (p.stock_status === 'out_of_stock') return 'bg-red-900/[0.06] border-l-2 border-red-500';
    if (p.stock_status === 'low_stock') return 'bg-amber-900/[0.06] border-l-2 border-amber-500';
    return '';
  }

  const adjustPreview = adjustModal ? (() => {
    const before = adjustModal.current_stock;
    const after = (adjustType === 'add' || adjustType === 'return') ? before + adjustQty : before - adjustQty;
    return { before, after };
  })() : null;

  async function handleAdjust() {
    if (!adjustModal || !adjustReason.trim()) return;
    setAdjustSaving(true);
    setAdjustError(null);
    try {
      const res = await createStockAdjustment({
        product_id: adjustModal.id,
        type: adjustType,
        quantity: adjustQty,
        reason: adjustReason,
      });
      if (!res.success) { setAdjustError(res.message || 'Lỗi'); return; }
      setAdjustModal(null);
      loadData();
    } catch (err: any) {
      setAdjustError(err?.message || 'Lỗi');
    } finally {
      setAdjustSaving(false);
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-main">Kho hàng</h1>
          <p className="text-xs text-text-muted mt-0.5">Quản lý tồn kho & nhập xuất</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/inventory/imports/new')} className="btn-primary flex items-center gap-1.5 !text-xs !py-2"><Package size={13} /> Nhập kho</button>
          <button onClick={() => navigate('/inventory/movements')} className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-text-main transition-colors cursor-pointer"><History size={13} /> Lịch sử</button>
          <button onClick={() => exportInventoryToExcel(products)} className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-text-main transition-colors cursor-pointer"><FileSpreadsheet size={13} /> Xuất Excel</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatsCard icon={Package} title="Tổng SKU" value={overview.totalSku} />
        <StatsCard icon={DollarSign} title="Giá trị kho" value={formatCompact(overview.totalValue)} />
        <div onClick={() => setStockFilter('low_stock')} className="cursor-pointer"><StatsCard icon={AlertTriangle} title="Sắp hết hàng" value={overview.lowStock} iconColor="text-warning" /></div>
        <div onClick={() => setStockFilter('out_of_stock')} className="cursor-pointer"><StatsCard icon={XCircle} title="Đang hết hàng" value={overview.outOfStock} iconColor="text-danger" /></div>
      </div>

      {/* Filters */}
      <div className="card !py-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 min-w-0 w-full sm:w-auto">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm sản phẩm, SKU..."
            className="w-full pl-9 pr-3 py-2 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          <button onClick={() => setCatFilter('all')} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${catFilter === 'all' ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>Tất cả</button>
          {categories.map((c: any) => (
            <button key={c.id} onClick={() => setCatFilter(c.id)} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${catFilter === c.id ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>{c.name}</button>
          ))}
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          {stockFilters.map(f => (
            <button key={f.key} onClick={() => setStockFilter(f.key)} className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${stockFilter === f.key ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>{f.label}</button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary" />
          <span className="ml-3 text-sm text-text-muted">Đang tải kho hàng...</span>
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-muted/50">
                  <th className="text-left px-4 py-3 font-semibold text-text-muted">Sản phẩm</th>
                  <th className="text-left px-3 py-3 font-semibold text-text-muted hidden lg:table-cell">Danh mục</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted">Tồn kho</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted">Min</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted">Trạng thái</th>
                  <th className="text-right px-3 py-3 font-semibold text-text-muted hidden md:table-cell">Giá vốn</th>
                  <th className="text-right px-3 py-3 font-semibold text-text-muted hidden md:table-cell">Giá bán</th>
                  <th className="text-right px-3 py-3 font-semibold text-text-muted hidden lg:table-cell">Giá trị kho</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted hidden lg:table-cell">Đã bán</th>
                  <th className="text-center px-4 py-3 font-semibold text-text-muted w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p: any) => (
                  <tr key={p.id} className={`border-b border-border-muted/30 hover:bg-bg-app/30 transition-colors ${getRowBorder(p)}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-bg-app border border-border-muted flex items-center justify-center shrink-0"><Package size={14} className="text-text-muted/50" /></div>
                        <div className="min-w-0"><p className="text-sm font-medium text-text-main truncate">{p.name}</p><p className="text-[10px] text-text-muted font-mono">{p.sku}</p></div>
                      </div>
                    </td>
                    <td className="px-3 py-3 hidden lg:table-cell"><span className="text-xs text-text-muted">{p.category_name || p.categories?.name || '—'}</span></td>
                    <td className="px-3 py-3 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className={`text-sm font-bold ${getStockColor(p)}`}>{p.current_stock} <span className="text-[10px] font-normal">{p.unit}</span></span>
                        <div className="w-12 h-1 bg-bg-app rounded-full mt-0.5 overflow-hidden">
                          <div className={`h-full rounded-full ${p.stock_status === 'out_of_stock' ? 'bg-text-muted/20' : p.stock_status === 'low_stock' ? 'bg-danger' : 'bg-success'}`} style={{ width: `${getStockBar(p)}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center text-xs text-text-muted">{p.min_stock}</td>
                    <td className="px-3 py-3 text-center"><StatusBadge status={p.stock_status === 'out_of_stock' ? 'out' : p.stock_status === 'low_stock' ? 'low' : 'normal'} type="stock" /></td>
                    <td className="px-3 py-3 text-right text-xs text-text-muted hidden md:table-cell">{formatVND(p.cost_price)}</td>
                    <td className="px-3 py-3 text-right text-xs font-semibold text-text-main hidden md:table-cell">{formatVND(p.sale_price)}</td>
                    <td className="px-3 py-3 text-right text-xs text-text-muted hidden lg:table-cell">{formatVND(p.stock_value || p.current_stock * p.cost_price)}</td>
                    <td className="px-3 py-3 text-center text-xs text-text-muted hidden lg:table-cell">{p.sold_count || 0}</td>
                    <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => { setAdjustModal(p); setAdjustType('add'); setAdjustQty(1); setAdjustReason(''); setAdjustError(null); }} className="p-1.5 rounded-lg hover:bg-bg-app transition-colors cursor-pointer" title="Điều chỉnh"><SlidersHorizontal size={12} className="text-text-muted" /></button>
                        <button className="p-1.5 rounded-lg hover:bg-bg-app transition-colors cursor-pointer" title="Lịch sử"><ClipboardList size={12} className="text-text-muted" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {products.length === 0 && <div className="text-center py-10"><p className="text-2xl mb-1">📦</p><p className="text-sm text-text-muted">Không tìm thấy sản phẩm</p></div>}
        </div>
      )}

      {/* Stock Adjust Modal */}
      <Modal open={!!adjustModal} onClose={() => setAdjustModal(null)} title={`Điều chỉnh kho — ${adjustModal?.name || ''}`} maxWidth="max-w-md">
        {adjustModal && (
          <div className="space-y-4">
            <div className="p-3 bg-bg-app rounded-xl text-center">
              <p className="text-xs text-text-muted">Tồn kho hiện tại</p>
              <p className={`text-2xl font-bold mt-0.5 ${getStockColor(adjustModal)}`}>{adjustModal.current_stock} <span className="text-sm font-normal text-text-muted">{adjustModal.unit}</span></p>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted block mb-2">Loại điều chỉnh</label>
              <div className="grid grid-cols-4 gap-1.5">
                {([['add', '➕', 'Thêm'], ['subtract', '➖', 'Giảm'], ['return', '🔄', 'Trả hàng'], ['damage', '🗑', 'Hỏng']] as const).map(([type, icon, label]) => (
                  <button key={type} type="button" onClick={() => setAdjustType(type)}
                    className={`p-2 rounded-lg text-center cursor-pointer transition-colors border ${adjustType === type ? 'bg-primary/15 border-primary/40 text-primary' : 'bg-bg-app border-border-muted text-text-muted'}`}>
                    <p className="text-lg">{icon}</p><p className="text-[9px] font-semibold mt-0.5">{label}</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-text-muted block mb-1">Số lượng</label>
              <input type="number" min={1} value={adjustQty} onChange={e => setAdjustQty(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2.5 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
            </div>
            {adjustPreview && (
              <div className="p-3 bg-bg-app rounded-xl flex items-center justify-center gap-2 text-sm">
                <span className="text-text-muted">{adjustPreview.before}</span>
                <span className="text-text-muted">→</span>
                <span className={`font-bold ${adjustPreview.after < 0 ? 'text-danger' : adjustPreview.after > adjustPreview.before ? 'text-success' : 'text-warning'}`}>{adjustPreview.after} {adjustModal.unit}</span>
                {adjustPreview.after < 0 && <span className="text-[10px] text-danger">⚠ Không thể âm</span>}
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-text-muted block mb-1">Lý do <span className="text-danger">*</span></label>
              <textarea value={adjustReason} onChange={e => setAdjustReason(e.target.value)} placeholder="Nhập lý do điều chỉnh (tối thiểu 10 ký tự)..." rows={3}
                className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none resize-none" />
            </div>
            {adjustError && <p className="text-xs text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">❌ {adjustError}</p>}
            <button onClick={handleAdjust} disabled={adjustReason.trim().length < 10 || (adjustPreview?.after ?? 0) < 0 || adjustSaving}
              className="w-full btn-primary !py-2.5 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {adjustSaving && <Loader2 size={14} className="animate-spin" />}
              {adjustSaving ? 'Đang xử lý...' : 'Xác nhận điều chỉnh'}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
