import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Plus, Trash2, Minus, Package, Loader2 } from 'lucide-react';
import { formatVND } from '../../utils/format';
import { getSuppliers } from '../../services/supplier.service.js';
import { getInventoryList, createStockImport } from '../../services/inventory.service.js';
import { useAuthStore } from '../../store/authStore';

export default function StockImportPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [supplierId, setSupplierId] = useState('');
  const [expectedDate, setExpectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Chưa thanh toán');
  const [paidAmount, setPaidAmount] = useState(0);
  
  const [productSearch, setProductSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [items, setItems] = useState<{ product_id: string; name: string; sku: string; unit: string; prev_cost: number; cost_price: number; quantity: number }[]>([]);

  // Fetch data
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function init() {
      setLoadingConfig(true);
      try {
        const [supRes, prodRes] = await Promise.all([
          getSuppliers({ is_active: true, limit: 200 }),
          getInventoryList({ limit: 1000 }) // Load all for fast search
        ]);
        if (supRes.success) setSuppliers(supRes.data || []);
        if (prodRes.success) setAllProducts(prodRes.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingConfig(false);
      }
    }
    init();
  }, []);

  const searchResults = useMemo(() => {
    if (!productSearch.trim()) return [];
    const q = productSearch.toLowerCase();
    return allProducts.filter(p => 
      !items.some(i => i.product_id === p.id) && 
      (p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q))
    ).slice(0, 5);
  }, [productSearch, items, allProducts]);

  const totalCost = items.reduce((s, i) => s + i.quantity * i.cost_price, 0);
  const totalQty = items.reduce((s, i) => s + i.quantity, 0);
  const remaining = totalCost - paidAmount;

  function addProduct(p: any) {
    setItems([...items, { product_id: p.id, name: p.name, sku: p.sku, unit: p.unit || 'cái', prev_cost: p.cost_price || 0, cost_price: p.cost_price || 0, quantity: 1 }]);
    setProductSearch('');
    setShowDropdown(false);
  }

  function updateItem(idx: number, field: string, value: number) {
    setItems(items.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  }

  function removeItem(idx: number) {
    setItems(items.filter((_, i) => i !== idx));
  }

  async function handleConfirm() {
    if (items.length === 0) return;
    setSaving(true);
    try {
      const data = {
        supplier_id: supplierId || null,
        note,
        expected_date: expectedDate,
        payment_status: paymentStatus,
        paid_amount: paidAmount,
        imported_by: user?.id,
        items: items.map(i => ({
          product_id: i.product_id,
          quantity: i.quantity,
          cost_price: i.cost_price
        }))
      };
      
      const { success, data: newImport, message } = await createStockImport(data);
      if (success) {
        navigate(`/inventory/imports/${newImport.id}`);
      } else {
        alert(message || 'Lỗi tạo phiếu nhập kho');
      }
    } catch (err) {
      console.error(err);
      alert('Lỗi tạo phiếu nhập kho');
    } finally {
      setSaving(false);
    }
  }

  if (loadingConfig) {
    return (
      <div className="flex items-center justify-center p-20">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate('/inventory')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Kho hàng</button>
        <h1 className="text-xl font-bold text-text-main">Nhập kho mới</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Items */}
        <div className="lg:col-span-2 space-y-4">
          {/* Supplier + date */}
          <div className="card">
            <h3 className="text-sm font-semibold text-text-main mb-3">Thông tin nhập kho</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-text-muted block mb-1">Nhà cung cấp</label>
                <select value={supplierId} onChange={e => setSupplierId(e.target.value)}
                  className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none cursor-pointer">
                  <option value="">Nhập không qua NCC</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} {s.phone ? `— ${s.phone}` : ''}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted block mb-1">Ngày nhập</label>
                <input type="date" value={expectedDate} onChange={e => setExpectedDate(e.target.value)}
                  className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-text-muted block mb-1">Ghi chú</label>
                <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ghi chú (tuỳ chọn)..." rows={2}
                  className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none resize-none" />
              </div>
            </div>
          </div>

          {/* Product search */}
          <div className="card h-full min-h-[300px]">
            <h3 className="text-sm font-semibold text-text-main mb-3">Danh sách hàng nhập</h3>
            <div className="relative mb-3">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input value={productSearch} onChange={e => { setProductSearch(e.target.value); setShowDropdown(true); }} onFocus={() => setShowDropdown(true)} placeholder="Tìm sản phẩm để thêm..."
                className="w-full pl-9 pr-3 py-2 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
              {showDropdown && searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-bg-card border border-border-muted rounded-xl shadow-xl z-10 max-h-48 overflow-y-auto">
                  {searchResults.map(p => (
                    <button key={p.id} onClick={() => addProduct(p)} className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-bg-app transition-colors cursor-pointer">
                      <div className="w-7 h-7 rounded-md bg-bg-app border border-border-muted flex items-center justify-center overflow-hidden shrink-0">
                        {p.image_url ? <img src={p.image_url} alt="" className="w-full h-full object-cover" /> : <Package size={11} className="text-text-muted/50" />}
                      </div>
                      <div className="flex-1 min-w-0"><p className="text-sm font-medium text-text-main truncate">{p.name}</p><p className="text-[10px] text-text-muted">{p.sku} · Tồn: {p.current_stock} {p.unit} · Giá vốn cũ: {formatVND(p.cost_price || 0)}</p></div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Items table */}
            {items.length === 0 ? (
              <div className="border-2 border-dashed border-border-muted rounded-xl p-8 mt-5 text-center"><p className="text-2xl mb-1">📦</p><p className="text-xs text-text-muted">Chưa có sản phẩm. Tìm kiếm để thêm.</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-muted/50">
                      <th className="text-left px-3 py-2 font-semibold text-text-muted min-w-[200px]">Sản phẩm</th>
                      <th className="text-center px-2 py-2 font-semibold text-text-muted w-16">ĐVT</th>
                      <th className="text-right px-2 py-2 font-semibold text-text-muted w-28">Giá vốn (₫)</th>
                      <th className="text-center px-2 py-2 font-semibold text-text-muted w-32">Số lượng</th>
                      <th className="text-right px-2 py-2 font-semibold text-text-muted w-28">Thành tiền</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const delta = item.cost_price - item.prev_cost;
                      return (
                        <tr key={item.product_id} className="border-b border-border-muted/30">
                          <td className="px-3 py-2.5"><p className="text-sm font-medium text-text-main line-clamp-2">{item.name}</p><p className="text-[10px] text-text-muted font-mono">{item.sku}</p></td>
                          <td className="px-2 py-2.5 text-center text-xs text-text-muted">{item.unit}</td>
                          <td className="px-2 py-2.5 text-right relative">
                            <input type="number" min={0} value={item.cost_price} onChange={e => updateItem(idx, 'cost_price', Math.max(0, parseInt(e.target.value) || 0))}
                              className="w-full max-w-[100px] bg-bg-app border border-border-muted rounded-md px-2 py-1 text-xs text-right text-text-main focus:border-primary/50 focus:outline-none" />
                            {delta !== 0 && <p className={`text-[9px] mt-0.5 absolute -bottom-3 right-2 truncate w-24 text-right ${delta > 0 ? 'text-warning' : 'text-success'}`}>{delta > 0 ? '+' : ''}{formatVND(delta)} cũ</p>}
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => updateItem(idx, 'quantity', Math.max(1, item.quantity - 1))} className="w-6 h-6 rounded-md bg-bg-app border border-border-muted flex items-center justify-center cursor-pointer shrink-0"><Minus size={10} /></button>
                              <input type="number" min={1} value={item.quantity} onChange={e => updateItem(idx, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-10 sm:w-14 bg-bg-app border border-border-muted rounded-md px-1 py-1 text-xs text-center text-text-main focus:border-primary/50 focus:outline-none" />
                              <button onClick={() => updateItem(idx, 'quantity', item.quantity + 1)} className="w-6 h-6 rounded-md bg-bg-app border border-border-muted flex items-center justify-center cursor-pointer shrink-0"><Plus size={10} /></button>
                            </div>
                          </td>
                          <td className="px-2 py-2.5 text-right text-xs font-bold text-text-main">{formatVND(item.quantity * item.cost_price)}</td>
                          <td className="py-2.5 text-center"><button onClick={() => removeItem(idx)} className="p-1.5 rounded-md hover:bg-danger/10 cursor-pointer"><Trash2 size={12} className="text-danger/60" /></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Summary */}
        <div className="lg:col-span-1">
          <div className="card lg:sticky lg:top-4 space-y-4">
            <h3 className="text-sm font-semibold text-text-main">Tổng kết nhập kho</h3>
            <div className="space-y-2 text-sm border-b border-border-muted/50 pb-3">
              <div className="flex justify-between"><span className="text-text-muted">Số loại SP:</span><span className="text-text-main font-semibold">{items.length}</span></div>
              <div className="flex justify-between"><span className="text-text-muted">Tổng số lượng:</span><span className="text-text-main font-semibold">{totalQty}</span></div>
              <div className="mt-2 text-right">
                <span className="text-text-muted text-[10px] block w-full mb-1">TỔNG TIỀN YÊU CẦU:</span>
                <span className="text-2xl font-bold text-primary">{formatVND(totalCost)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-text-muted block mb-2">Thanh toán NCC</label>
              <div className="grid grid-cols-3 gap-1 mb-2">
                {['Chưa thanh toán', 'Thanh toán một phần', 'Đã thanh toán'].map(s => (
                  <button key={s} type="button" onClick={() => { setPaymentStatus(s); if (s === 'Đã thanh toán') setPaidAmount(totalCost); else if (s === 'Chưa thanh toán') setPaidAmount(0); }}
                    className={`py-1.5 px-1 rounded-lg text-[9px] font-semibold border cursor-pointer transition-colors text-center truncate ${paymentStatus === s ? 'bg-primary/15 border-primary/40 text-primary' : 'bg-bg-app border-border-muted text-text-muted hover:bg-bg-app/80'}`} title={s}>
                    {s === 'Chưa thanh toán' ? 'Chưa TT' : s === 'Đã thanh toán' ? 'Đã TT' : 'Một phần'}
                  </button>
                ))}
              </div>
              
              {paymentStatus === 'Thanh toán một phần' && (
                <div>
                  <label className="text-[10px] text-text-muted">Đã trả (VND):</label>
                  <input type="number" min={0} max={totalCost} value={paidAmount} onChange={e => setPaidAmount(Math.min(totalCost, Math.max(0, parseInt(e.target.value) || 0)))}
                    className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-1.5 text-sm text-text-main focus:border-primary/50 focus:outline-none mt-1" />
                </div>
              )}
              {remaining > 0 && <p className="text-xs text-warning font-semibold mt-2">Còn nợ NCC: {formatVND(remaining)}</p>}
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={() => navigate('/inventory')} className="flex-1 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer">Huỷ</button>
              <button onClick={handleConfirm} disabled={items.length === 0 || saving} className="flex-1 btn-primary disabled:opacity-40 disabled:cursor-not-allowed flex justify-center items-center gap-1.5">
                {saving ? <Loader2 size={16} className="animate-spin" /> : '💾 Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
