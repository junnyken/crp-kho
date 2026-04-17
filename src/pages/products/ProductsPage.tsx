import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Search, Plus, Loader2, Trash2, Tag, LayoutGrid, List, Edit3, ChevronLeft, ChevronRight, AlertTriangle, CalendarDays } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { formatVND } from '../../utils/format';
import { getProducts, getCategories, deleteProduct } from '../../services/product.service.js';
import { Check } from 'lucide-react'; // Added Check icon
import ProductFormModal from '../../components/products/ProductFormModal';

interface ProductItem {
  id: string;
  name: string;
  sku: string;
  category_id: string | null;
  categories?: { id: string; name: string; icon?: string | null };
  image_url: string | null;
  cost_price: number;
  sale_price: number;
  current_stock: number;
  min_stock: number;
  unit: string;
  stock_status?: string;
  // TapHoa fields
  barcode?: string;
  brand?: string;
  unit_box?: string;
  qty_per_box?: number;
  unit_pack?: string;
  qty_per_pack?: number;
  unit_single?: string;
  price_box?: number;
  price_pack?: number;
  price_single?: number;
}

interface CategoryItem {
  id: string;
  name: string;
  icon?: string | null;
}

type ViewMode = 'grid' | 'list';
const ITEMS_PER_PAGE = 20;

import ImportExcelModal from '../../components/products/ImportExcelModal';

export default function ProductsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Tất cả');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<ProductItem | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem('taphoa_product_view') as ViewMode) || 'grid';
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Live data state
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Save view preference
  const handleViewChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('taphoa_product_view', mode);
  };

  // Load categories (deduplicate by name)
  useEffect(() => {
    getCategories().then((res: any) => {
      if (res.success) {
        const all = res.data || [];
        const seen = new Set<string>();
        const unique = all.filter((c: CategoryItem) => {
          if (seen.has(c.name)) return false;
          seen.add(c.name);
          return true;
        });
        setCategories(unique);
      }
    });
  }, []);

  // Load products
  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const filters: any = {};
      if (search) filters.search = search;
      if (catFilter !== 'Tất cả') {
        const cat = categories.find(c => c.name === catFilter);
        if (cat) filters.category_id = cat.id;
      }
      filters.is_active = true;
      filters.limit = 200;

      const res = await getProducts(filters);
      if (res.success) {
        setProducts(res.data || []);
      }
    } catch (err) {
      console.error('Lỗi tải hàng hoá:', err);
    } finally {
      setLoading(false);
    }
  }, [search, catFilter, categories]);

  // Reset page when filters change
  useEffect(() => {
    setSelectedIds([]); // Clear selection when switching tabs/search
    setCurrentPage(1);
  }, [search, catFilter]);

  // Pagination logic
  const totalPages = Math.ceil(products.length / ITEMS_PER_PAGE);
  const paginatedProducts = products.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    if (categories.length > 0 || catFilter === 'Tất cả') {
      loadProducts();
    }
  }, [loadProducts]);

  const handleDelete = async (e: React.MouseEvent, p: ProductItem) => {
    e.stopPropagation();
    if (window.confirm(`Bạn có chắc muốn xóa "${p.name}" không?`)) {
      const res = await deleteProduct(p.id);
      if (res.success) {
        setSelectedIds(prev => prev.filter(id => id !== p.id));
        loadProducts();
      } else {
        alert('Lỗi khi xóa: ' + res.message);
      }
    }
  };

  const toggleSelection = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Bạn có chắc muốn xóa ${selectedIds.length} sản phẩm đã chọn? Các đơn hàng liên quan vẫn sẽ giữ lại dữ liệu nhưng sản phẩm sẽ bị ẩn.`)) {
      setLoading(true);
      let successCount = 0;
      for (const id of selectedIds) {
        const res = await deleteProduct(id);
        if (res.success) successCount++;
      }
      setSelectedIds([]);
      loadProducts();
      alert(`Đã xóa thành công ${successCount}/${selectedIds.length} sản phẩm.`);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* ════ SEARCH BAR — Big, prominent, easy to find ══════ */}
      <div className="relative">
        <Search size={24} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Tìm hàng hoá, mã vạch, thương hiệu..."
          className="w-full pl-12 pr-4 py-4 bg-white border-2 border-gray-200 rounded-2xl text-lg text-text-main placeholder-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all font-semibold shadow-sm"
          autoComplete="off"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main text-sm">✕</button>
        )}
      </div>

      {/* ══════ CATEGORY PILLS ══════ */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap" style={{ scrollbarWidth: 'thin' }}>
        {[{ name: 'Tất cả', icon: '📦' }, ...categories.map(c => ({ name: c.name, icon: c.icon || '📁' }))].map(c => (
          <button 
            key={c.name} 
            onClick={() => setCatFilter(c.name)} 
            className={`px-5 py-3 text-base font-bold rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
              catFilter === c.name 
                ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                : 'bg-white border border-gray-200 text-text-muted hover:text-text-main hover:border-primary/30 shadow-sm'
            }`}
          >
            <span>{c.icon}</span> {c.name}
          </button>
        ))}
      </div>

      {/* ══════ TOOLBAR ══════ */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {!loading && (
            <p className="text-sm text-text-muted font-medium hidden sm:block">
              {products.length} hàng hoá {catFilter !== 'Tất cả' ? `trong "${catFilter}"` : ''}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-white border border-gray-200 rounded-xl p-0.5 shrink-0 shadow-sm">
            <button
              onClick={() => handleViewChange('grid')}
              className={`p-2 rounded-lg transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-text-muted hover:text-text-main'}`}
              title="Dạng thẻ lớn"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => handleViewChange('list')}
              className={`p-2 rounded-lg transition-all cursor-pointer ${viewMode === 'list' ? 'bg-primary text-white' : 'text-text-muted hover:text-text-main'}`}
              title="Dạng danh sách"
            >
              <List size={16} />
            </button>
          </div>
          
          {/* Import Button */}
          <button onClick={() => setIsImportModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 bg-white border-2 border-gray-200 text-text-main font-bold text-sm rounded-xl hover:border-primary transition-colors cursor-pointer shrink-0 shadow-sm">
             📥 Nhập từ File
          </button>

          <button onClick={() => setIsAddModalOpen(true)} className="btn-primary flex items-center gap-2 px-5 py-2.5 shrink-0">
            <Plus size={18} strokeWidth={2.5} /> Thêm hàng
          </button>
        </div>
      </div>

      {/* ══════ CONTENT ══════ */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary" />
          <span className="ml-3 text-sm text-text-muted">Đang tải hàng hoá...</span>
        </div>
      ) : products.length === 0 ? (
        <EmptyState icon={Package} title={search ? `Không tìm thấy "${search}"` : "Chưa có hàng hoá nào"} />
      ) : viewMode === 'grid' ? (
        /* ╔═══════ GRID VIEW — Thẻ lớn, dễ nhìn ═══════╗ */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 stagger">
          {paginatedProducts.map(p => {
            const isLow = p.current_stock <= p.min_stock;
            const hasMultiPrice = (p.price_box && p.price_box > 0) || (p.price_pack && p.price_pack > 0);
            return (
              <div key={p.id} onClick={() => setEditProduct(p)} className={`card !p-0 overflow-hidden hover:border-primary/30 hover:shadow-lg transition-all duration-200 cursor-pointer group ${isLow ? '!border-red-300' : ''} ${selectedIds.includes(p.id) ? '!border-primary ring-2 ring-primary/20' : ''}`}>
                {/* Image */}
                <div className={`aspect-square w-full flex items-center justify-center relative ${isLow ? 'bg-red-50' : 'bg-gray-50'}`}>
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-contain p-2" />
                  ) : (
                    <Package size={48} className="text-text-muted/15 group-hover:scale-110 transition-transform" />
                  )}
                  {/* Select Checkbox */}
                  <div 
                    onClick={(e) => toggleSelection(e, p.id)} 
                    className={`absolute top-2 left-2 w-6 h-6 rounded-md border-2 z-20 flex items-center justify-center transition-all cursor-pointer ${
                      selectedIds.includes(p.id) ? 'bg-primary border-primary' : 'bg-white/80 border-gray-300 hover:border-primary shadow-sm'
                    }`}
                  >
                    {selectedIds.includes(p.id) && <Check size={14} className="text-white font-bold" />}
                  </div>

                  {isLow && <div className="absolute top-2 right-2"><StatusBadge status="low" type="stock" /></div>}
                  {p.categories && <span className="absolute top-2 left-10 px-3 py-1.5 bg-green-600/90 backdrop-blur-sm rounded-lg text-sm font-bold text-white max-w-[140px] truncate">{p.categories.icon || ''} {p.categories.name}</span>}
                  
                  {/* Hover Actions */}
                  <div className="absolute right-2 bottom-2 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all flex gap-1 z-10">
                    <button onClick={(e) => { e.stopPropagation(); setEditProduct(p); }} className="p-2 bg-white text-primary hover:bg-primary hover:text-white rounded-lg transition-colors cursor-pointer shadow-md" title="Sửa">
                      <Edit3 size={14} />
                    </button>
                    <button onClick={(e) => handleDelete(e, p)} className="p-2 bg-white text-danger hover:bg-danger hover:text-white rounded-lg transition-colors cursor-pointer shadow-md" title="Xóa">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4 space-y-2.5">
                  {/* Product Name — Large */}
                  <div>
                    <h3 className="text-lg font-bold text-text-main line-clamp-2 leading-snug">{p.name}</h3>
                    {p.brand && <p className="text-sm text-text-muted mt-0.5">{p.brand}</p>}
                  </div>

                  {/* Giá 3 cấp — KEY FEATURE */}
                  <div className="space-y-1.5">
                    {/* Giá lẻ (luôn hiển thị) */}
                    <div className="flex items-center justify-between">
                      <span className="text-base font-semibold text-text-muted">🏷️ Lẻ ({p.unit_single || p.unit})</span>
                      <span className="text-xl font-black text-primary">{formatVND(p.price_single || p.sale_price)}</span>
                    </div>
                    
                    {/* Giá lốc */}
                    {p.price_pack && p.price_pack > 0 && (
                      <div className="flex items-center justify-between bg-blue-500/5 px-2 py-1 rounded-lg">
                        <span className="text-sm font-semibold text-blue-500">📦 {p.unit_pack || 'Lốc'} ({p.qty_per_pack || '?'} {p.unit_single || p.unit})</span>
                        <span className="text-sm font-bold text-text-main">{formatVND(p.price_pack)}</span>
                      </div>
                    )}

                    {/* Giá thùng */}
                    {p.price_box && p.price_box > 0 && (
                      <div className="flex items-center justify-between bg-purple-500/5 px-2 py-1 rounded-lg">
                        <span className="text-sm font-semibold text-purple-500">📦📦 {p.unit_box || 'Thùng'} ({p.qty_per_box || '?'} {p.unit_single || p.unit})</span>
                        <span className="text-sm font-bold text-text-main">{formatVND(p.price_box)}</span>
                      </div>
                    )}
                  </div>

                  {/* Stock bar */}
                  <div className="pt-2 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-text-muted font-semibold">Tồn kho</span>
                      <span className={`text-base font-bold ${isLow ? 'text-danger' : 'text-success'}`}>
                        {p.current_stock} <span className="font-normal text-text-muted text-xs">/ {p.min_stock} {p.unit}</span>
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${isLow ? 'bg-danger' : 'bg-success'}`} style={{ width: `${Math.min((p.current_stock / Math.max(p.min_stock * 3, 1)) * 100, 100)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ╔═══════ LIST VIEW — Compact table ═══════╗ */
        <div className="card !p-0 overflow-hidden">
          <div className="hidden md:grid md:grid-cols-[40px_1fr_140px_140px_140px_130px_100px] gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200 text-sm font-semibold text-text-muted uppercase tracking-wider">
            <div className="flex items-center justify-center">
              <div 
                onClick={() => setSelectedIds(selectedIds.length === paginatedProducts.length ? [] : paginatedProducts.map(p => p.id))}
                className={`w-4 h-4 rounded cursor-pointer border flex items-center justify-center ${selectedIds.length === paginatedProducts.length && paginatedProducts.length > 0 ? 'bg-primary border-primary' : 'border-gray-300 hover:border-primary'}`}
              >
                {selectedIds.length === paginatedProducts.length && paginatedProducts.length > 0 && <Check size={12} className="text-white" />}
              </div>
            </div>
            <div>Hàng hoá</div>
            <div className="text-right">Giá lẻ</div>
            <div className="text-right">Giá lốc</div>
            <div className="text-right">Giá thùng</div>
            <div className="text-center">Tồn kho</div>
            <div className="text-center">Thao tác</div>
          </div>
          <div className="divide-y divide-border-muted/50">
            {paginatedProducts.map((p) => {
              const isLow = p.current_stock <= p.min_stock;
              return (
                <div key={p.id} onClick={() => setEditProduct(p)} className={`grid grid-cols-1 md:grid-cols-[40px_1fr_140px_140px_140px_130px_100px] gap-3 px-4 py-3 hover:bg-orange-50/50 transition-all cursor-pointer group items-center ${isLow ? 'bg-red-50/50' : ''} ${selectedIds.includes(p.id) ? 'bg-orange-50' : ''}`}>
                  {/* Select Checkbox */}
                  <div className="hidden md:flex items-center justify-center">
                    <div 
                      onClick={(e) => toggleSelection(e, p.id)}
                      className={`w-4 h-4 rounded cursor-pointer border flex items-center justify-center ${selectedIds.includes(p.id) ? 'bg-primary border-primary' : 'border-gray-300 group-hover:border-primary'}`}
                    >
                      {selectedIds.includes(p.id) && <Check size={12} className="text-white" />}
                    </div>
                  </div>
                  {/* Name */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0">
                      {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-contain" /> : <Package size={16} className="text-text-muted/30" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-text-main truncate group-hover:text-primary transition-colors">{p.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        {p.brand && <span className="text-xs text-text-muted">{p.brand}</span>}
                        {p.categories && <span className="px-1.5 py-0.5 bg-green-50 border border-green-200 rounded text-xs font-medium text-green-700">{p.categories.name}</span>}
                        {isLow && <StatusBadge status="low" type="stock" />}
                      </div>
                    </div>
                  </div>
                  {/* Prices */}
                  <div className="text-right">
                    <p className="text-base font-bold text-primary">{formatVND(p.price_single || p.sale_price)}</p>
                    <p className="text-xs text-text-muted">/{p.unit_single || p.unit}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-semibold text-blue-500">{p.price_pack ? formatVND(p.price_pack) : '—'}</p>
                    {p.price_pack ? <p className="text-xs text-text-muted">/{p.unit_pack || 'lốc'}</p> : null}
                  </div>
                  <div className="text-right">
                    <p className="text-base font-semibold text-purple-500">{p.price_box ? formatVND(p.price_box) : '—'}</p>
                    {p.price_box ? <p className="text-xs text-text-muted">/{p.unit_box || 'thùng'}</p> : null}
                  </div>
                  {/* Stock */}
                  <div className="flex flex-col items-center gap-1">
                    <span className={`text-base font-bold ${isLow ? 'text-danger' : 'text-success'}`}>{p.current_stock} {p.unit}</span>
                    <div className="w-full max-w-[80px] bg-gray-100 rounded-full h-1.5 overflow-hidden">
                      <div className={`h-full rounded-full ${isLow ? 'bg-danger' : 'bg-success'}`} style={{ width: `${Math.min((p.current_stock / Math.max(p.min_stock * 3, 1)) * 100, 100)}%` }} />
                    </div>
                  </div>
                  {/* Actions */}
                  <div className="flex items-center justify-center gap-1">
                    <button onClick={(e) => { e.stopPropagation(); setEditProduct(p); }} className="p-2 rounded-lg text-text-muted hover:text-primary hover:bg-orange-50 transition-colors cursor-pointer" title="Sửa"><Edit3 size={14} /></button>
                    <button onClick={(e) => handleDelete(e, p)} className="p-2 rounded-lg text-text-muted hover:text-danger hover:bg-red-50 transition-colors cursor-pointer" title="Xóa"><Trash2 size={14} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════ PAGINATION ══════ */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-2">
          <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2.5 rounded-xl text-text-muted hover:text-primary hover:bg-primary/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
            <ChevronLeft size={20} />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
            .reduce<(number | 'dots')[]>((acc, page, i, arr) => {
              if (i > 0 && page - (arr[i - 1] as number) > 1) acc.push('dots');
              acc.push(page);
              return acc;
            }, [])
            .map((item, i) =>
              item === 'dots' ? (
                <span key={`dots-${i}`} className="px-2 text-text-muted text-sm">…</span>
              ) : (
                <button key={item} onClick={() => setCurrentPage(item as number)} className={`w-10 h-10 rounded-xl text-sm font-bold cursor-pointer ${currentPage === item ? 'bg-primary text-black' : 'text-text-muted hover:text-primary hover:bg-primary/10'}`}>{item}</button>
              )
            )}
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2.5 rounded-xl text-text-muted hover:text-primary hover:bg-primary/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
            <ChevronRight size={20} />
          </button>
        </div>
      )}
      
      <ProductFormModal 
        open={isAddModalOpen || !!editProduct} 
        onClose={() => { setIsAddModalOpen(false); setEditProduct(null); }} 
        onSubmitSuccess={() => {
          loadProducts();
          setEditProduct(null);
          setIsAddModalOpen(false);
        }}
        editProduct={editProduct}
      />

      <ImportExcelModal
        open={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={() => {
          loadProducts();
          setIsImportModalOpen(false);
        }}
      />

      {/* ══════ BULK ACTIONS BAR ══════ */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-white border-2 border-primary text-text-main px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-5 z-50 animate-fade-in-up md:bottom-10">
          <span className="font-bold whitespace-nowrap text-sm">Đã chọn {selectedIds.length} mục</span>
          <div className="h-6 w-px bg-gray-200" />
          <button 
            onClick={handleBulkDelete} 
            className="text-danger hover:text-white flex items-center gap-1.5 font-bold cursor-pointer whitespace-nowrap text-sm"
          >
            <Trash2 size={16} strokeWidth={2.5} /> Xoá đã chọn
          </button>
          <button 
            onClick={() => setSelectedIds([])} 
            className="text-text-muted hover:text-text-main text-xs font-semibold ml-2 cursor-pointer bg-gray-100 px-3 py-1.5 rounded-lg"
          >
            Hủy
          </button>
        </div>
      )}
    </div>
  );
}
