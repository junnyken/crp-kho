import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Plus, Minus, Trash2, Package, UserPlus, Loader2, CalendarDays, ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react';
import RankBadge from '../../components/ui/RankBadge';
import { getProducts } from '../../services/product.service.js';
import { getCustomers } from '../../services/customer.service.js';
import { createOrder } from '../../services/order.service.js';
import { useAuthStore } from '../../store/authStore';
import { formatVND } from '../../utils/format';

interface CartItem { product: any; quantity: number; sale_price: number; cost_price: number; }

const channels = ['Trực tiếp', 'Facebook', 'Zalo', 'Shopee', 'Website'];
const payMethods = ['Tiền mặt', 'Chuyển khoản', 'Công nợ', 'Kết hợp'];

export default function CreateOrderPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [customer, setCustomer] = useState<any | null>(null);
  const [custSearch, setCustSearch] = useState('');
  const [custOpen, setCustOpen] = useState(false);
  const [prodSearch, setProdSearch] = useState('');
  const [prodOpen, setProdOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [channel, setChannel] = useState('Trực tiếp');
  const [payMethod, setPayMethod] = useState('Tiền mặt');
  const [paidAmount, setPaidAmount] = useState(0);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);

  // Delivery
  const [deliveryMode, setDeliveryMode] = useState<'now' | 'scheduled'>('now');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Mobile wizard step
  const [mobileStep, setMobileStep] = useState(1);
  const mobileSteps = ['Khách hàng', 'Sản phẩm', 'Thanh toán'];

  // Live data
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [allCustomers, setAllCustomers] = useState<any[]>([]);

  useEffect(() => {
    getProducts({ limit: 200 }).then(res => { if (res.success) setAllProducts(res.data || []); }).catch(() => {});
    getCustomers({ limit: 200 }).then(res => { if (res.success) setAllCustomers(res.data || []); }).catch(() => {});
  }, []);

  const subtotal = cart.reduce((s, i) => s + i.quantity * i.sale_price, 0);
  const total = Math.max(subtotal - discount, 0);
  const remaining = Math.max(total - paidAmount, 0);

  const custResults = useMemo(() => {
    if (!custSearch.trim()) return allCustomers.slice(0, 5);
    const q = custSearch.toLowerCase();
    return allCustomers.filter((c: any) => c.full_name?.toLowerCase().includes(q) || c.phone?.includes(q));
  }, [custSearch, allCustomers]);

  const prodResults = useMemo(() => {
    if (!prodSearch.trim()) return [];
    const q = prodSearch.toLowerCase();
    return allProducts.filter((p: any) => p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q)).slice(0, 6);
  }, [prodSearch, allProducts]);

  function addProduct(p: any) {
    const existing = cart.find(i => i.product.id === p.id);
    if (existing) {
      setCart(cart.map(i => i.product.id === p.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { product: p, quantity: 1, sale_price: p.sale_price, cost_price: p.cost_price }]);
    }
    setProdSearch(''); setProdOpen(false);
  }

  function updateQty(id: string, delta: number) {
    setCart(cart.map(i => i.product.id === id ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i));
  }

  function removeItem(id: string) { setCart(cart.filter(i => i.product.id !== id)); }

  function updatePrice(id: string, price: number) {
    setCart(cart.map(i => i.product.id === id ? { ...i, sale_price: price } : i));
  }

  async function handleSubmit() {
    if (!cart.length) return;
    // validate stock
    for (const item of cart) {
      if (item.quantity > item.product.current_stock) {
        setStockError(item.product.id);
        return;
      }
    }
    setStockError(null);
    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await createOrder({
        customer_id: customer?.id || null,
        created_by: user?.id || 'u-001',
        sales_channel: channel,
        payment_method: payMethod,
        paid_amount: paidAmount,
        discount,
        note: note || null,
        delivery_date: deliveryMode === 'now' ? todayStr : (deliveryDate || null),
        delivery_note: deliveryNote || null,
        items: cart.map(i => ({
          product_id: i.product.id,
          quantity: i.quantity,
          sale_price: i.sale_price,
          cost_price: i.cost_price,
        })),
      });

      if (!res.success) {
        setSubmitError(res.message || 'Lỗi khi tạo đơn');
        return;
      }
      navigate('/orders');
    } catch (err: any) {
      setSubmitError(err?.message || 'Lỗi không xác định');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <button onClick={() => navigate('/orders')} className="flex items-center gap-1.5 text-sm text-text-muted hover:text-primary mb-4 transition-colors cursor-pointer">
        <ArrowLeft size={14} /> Đơn hàng
      </button>
      <h1 className="text-xl font-bold text-text-main mb-5 hidden lg:block">Tạo đơn hàng mới</h1>

      {/* Mobile Step Indicator */}
      <div className="lg:hidden mb-4">
        <h1 className="text-lg font-bold text-text-main mb-3">Tạo đơn hàng</h1>
        <div className="flex items-center gap-1">
          {mobileSteps.map((step, i) => (
            <button key={i} onClick={() => setMobileStep(i + 1)}
              className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
                mobileStep === i + 1 ? 'bg-primary text-black' : mobileStep > i + 1 ? 'bg-primary/20 text-primary' : 'bg-bg-card text-text-muted border border-border-muted'
              }`}>
              <span className="w-4 h-4 rounded-full bg-black/20 flex items-center justify-center text-[9px]">{mobileStep > i + 1 ? '✓' : i + 1}</span>
              {step}
            </button>
          ))}
        </div>
        {cart.length > 0 && (
          <div className="flex items-center justify-end gap-1.5 mt-2 text-xs text-primary font-semibold">
            <ShoppingCart size={12} /> {cart.length} SP · {formatVND(total)}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* LEFT — Products */}
        <div className="lg:col-span-2 space-y-4">
          {/* Customer select */}
          <div className={`card ${mobileStep !== 1 ? 'hidden lg:block' : ''}`}>
            <h3 className="text-sm font-semibold text-text-main mb-3">Khách hàng</h3>
            {customer ? (
              <div className="flex items-center justify-between p-3 bg-bg-app rounded-xl border border-border-muted">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">{customer.full_name?.charAt(0)}</div>
                  <div><p className="text-sm font-semibold text-text-main">{customer.full_name}</p><p className="text-xs text-text-muted">{customer.phone}</p></div>
                  <RankBadge rank={customer.rank} />
                </div>
                <button onClick={() => setCustomer(null)} className="text-xs text-text-muted hover:text-danger cursor-pointer">Bỏ chọn</button>
              </div>
            ) : (
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input value={custSearch} onChange={e => { setCustSearch(e.target.value); setCustOpen(true); }}
                  onFocus={() => setCustOpen(true)} placeholder="Tìm khách hàng (tên, SĐT)..."
                  className="w-full pl-9 pr-3 py-2.5 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none transition-colors" />
                {custOpen && (
                  <div className="mt-1 lg:absolute lg:left-0 lg:right-0 lg:top-full bg-bg-card border border-border-muted rounded-xl shadow-xl z-20 max-h-60 overflow-y-auto">
                    {custResults.map((c: any) => (
                      <button key={c.id} onClick={() => { setCustomer(c); setCustOpen(false); setCustSearch(''); }}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-bg-app w-full text-left transition-colors cursor-pointer">
                        <div className="w-7 h-7 rounded-full bg-border-muted flex items-center justify-center text-[10px] font-bold text-text-muted">{c.full_name?.charAt(0)}</div>
                        <div className="flex-1 min-w-0"><p className="text-sm text-text-main font-medium truncate">{c.full_name}</p><p className="text-[10px] text-text-muted">{c.phone}</p></div>
                        <RankBadge rank={c.rank} />
                      </button>
                    ))}
                    <button className="flex items-center gap-2 px-4 py-2.5 text-xs text-primary font-semibold hover:bg-bg-app w-full cursor-pointer border-t border-border-muted/50">
                      <UserPlus size={12} /> Thêm khách mới
                    </button>
                  </div>
                )}
                {!customer && !custOpen && <p className="text-xs text-text-muted mt-1.5">Bỏ trống = Khách vãng lai</p>}
              </div>
            )}
          </div>

          {/* Product search */}
          <div className={`card ${mobileStep !== 2 ? 'hidden lg:block' : ''}`}>
            <h3 className="text-sm font-semibold text-text-main mb-3">Thêm sản phẩm</h3>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input value={prodSearch} onChange={e => { setProdSearch(e.target.value); setProdOpen(true); }}
                onFocus={() => setProdOpen(true)} placeholder="Tìm sản phẩm (tên, SKU)..."
                className="w-full pl-9 pr-3 py-2.5 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none transition-colors" />
              {prodOpen && prodResults.length > 0 && (
                <div className="mt-1 lg:absolute lg:left-0 lg:right-0 lg:top-full bg-bg-card border border-border-muted rounded-xl shadow-xl z-20 max-h-72 overflow-y-auto">
                  {prodResults.map((p: any) => (
                    <button key={p.id} onClick={() => addProduct(p)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-bg-app w-full text-left transition-colors cursor-pointer">
                      <div className="w-9 h-9 rounded-lg bg-bg-app border border-border-muted flex items-center justify-center"><Package size={14} className="text-text-muted/40" /></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-text-main font-medium truncate">{p.name}</p>
                        <p className="text-[10px] text-text-muted">{p.sku} · {p.current_stock} {p.unit} tồn</p>
                      </div>
                      <span className="text-xs font-bold text-primary">{formatVND(p.sale_price)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cart */}
          {cart.length > 0 && (
            <div className={`card !p-0 overflow-hidden ${mobileStep !== 2 ? 'hidden lg:block' : ''}`}>
              <div className="px-5 py-3 border-b border-border-muted/50">
                <h3 className="text-sm font-semibold text-text-main">Sản phẩm đã chọn ({cart.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-muted/50">
                      <th className="text-left px-5 py-2 font-semibold text-text-muted">Sản phẩm</th>
                      <th className="text-right px-3 py-2 font-semibold text-text-muted">Giá bán</th>
                      <th className="text-center px-3 py-2 font-semibold text-text-muted">SL</th>
                      <th className="text-right px-3 py-2 font-semibold text-text-muted">Thành tiền</th>
                      <th className="text-center px-3 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map(item => {
                      const overStock = item.quantity > item.product.current_stock;
                      const isErr = stockError === item.product.id;
                      return (
                        <tr key={item.product.id} className={`border-b border-border-muted/30 ${isErr ? 'bg-danger/5' : ''}`}>
                          <td className="px-5 py-3">
                            <p className="text-sm font-medium text-text-main">{item.product.name}</p>
                            <p className="text-[10px] text-text-muted">{item.product.sku} · Kho: {item.product.current_stock} {item.product.unit}</p>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <input type="number" value={item.sale_price} onChange={e => updatePrice(item.product.id, +e.target.value)}
                              className="w-28 text-right bg-bg-app border border-border-muted rounded-lg px-2 py-1 text-xs text-text-main focus:border-primary/50 focus:outline-none" />
                            {item.sale_price !== item.product.sale_price && <p className="text-[9px] text-text-muted line-through mt-0.5">{formatVND(item.product.sale_price)}</p>}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => updateQty(item.product.id, -1)} className="w-6 h-6 rounded-md bg-bg-app border border-border-muted flex items-center justify-center hover:bg-border-muted transition-colors cursor-pointer"><Minus size={10} className="text-text-muted" /></button>
                              <span className={`w-8 text-center text-xs font-bold ${overStock ? 'text-danger' : 'text-text-main'}`}>{item.quantity}</span>
                              <button onClick={() => updateQty(item.product.id, 1)} className="w-6 h-6 rounded-md bg-bg-app border border-border-muted flex items-center justify-center hover:bg-border-muted transition-colors cursor-pointer"><Plus size={10} className="text-text-muted" /></button>
                            </div>
                            {overStock && <p className="text-[9px] text-danger text-center mt-0.5">Chỉ còn {item.product.current_stock}</p>}
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-text-main text-xs">{formatVND(item.quantity * item.sale_price)}</td>
                          <td className="px-3 py-3 text-center">
                            <button onClick={() => removeItem(item.product.id)} className="p-1 rounded-md hover:bg-danger/10 transition-colors cursor-pointer"><Trash2 size={12} className="text-danger/60" /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT — Summary */}
        <div className={`lg:col-span-1 ${mobileStep !== 3 ? 'hidden lg:block' : ''}`}>
          <div className="card sticky top-4 space-y-4">
            <h3 className="text-sm font-semibold text-text-main">Chi tiết đơn hàng</h3>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-text-muted">Tạm tính:</span><span className="text-text-main font-medium">{formatVND(subtotal)}</span></div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Giảm giá:</span>
                <input type="number" value={discount} onChange={e => setDiscount(+e.target.value)} className="w-28 text-right bg-bg-app border border-border-muted rounded-lg px-2 py-1 text-xs text-text-main focus:border-primary/50 focus:outline-none" />
              </div>
              <div className="border-t border-border-muted/50 pt-2 flex justify-between">
                <span className="text-sm font-bold text-text-main">TỔNG CỘNG:</span>
                <span className="text-lg font-bold text-primary">{formatVND(total)}</span>
              </div>
            </div>

            <div className="border-t border-border-muted/50 pt-3 space-y-3">
              <div>
                <label className="text-xs font-semibold text-text-muted block mb-1">Kênh bán hàng</label>
                <select value={channel} onChange={e => setChannel(e.target.value)} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none cursor-pointer">
                  {channels.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted block mb-1">Phương thức thanh toán</label>
                <select value={payMethod} onChange={e => setPayMethod(e.target.value)} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none cursor-pointer">
                  {payMethods.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-text-muted block mb-1">Đã thanh toán</label>
                <input type="number" value={paidAmount} onChange={e => setPaidAmount(+e.target.value)} className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
              </div>
              {remaining > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">Còn lại:</span>
                  <span className="font-bold text-warning">{formatVND(remaining)}</span>
                </div>
              )}
            </div>

            {/* Delivery section */}
            <div className="border-t border-border-muted/50 pt-3 space-y-3">
              <label className="text-xs font-semibold text-text-muted flex items-center gap-1.5"><CalendarDays size={12} className="text-primary" /> 📅 Ngày giao hàng</label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="delivery" checked={deliveryMode === 'now'} onChange={() => setDeliveryMode('now')} className="accent-[#C8E600]" />
                  <span className="text-xs text-text-main">Giao ngay (hôm nay)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="delivery" checked={deliveryMode === 'scheduled'} onChange={() => setDeliveryMode('scheduled')} className="accent-[#C8E600]" />
                  <span className="text-xs text-text-main">Hẹn ngày giao</span>
                </label>
                {deliveryMode === 'scheduled' && (
                  <input type="date" min={tomorrowStr} value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)}
                    className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary/50 focus:outline-none" />
                )}
              </div>
              <div>
                <label className="text-[10px] font-semibold text-text-muted block mb-1">📝 Ghi chú giao hàng</label>
                <input value={deliveryNote} onChange={e => setDeliveryNote(e.target.value)} placeholder="VD: Giao buổi sáng, gọi trước 30p..."
                  className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-xs text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
              </div>
            </div>

            <div className="border-t border-border-muted/50 pt-3">
              <label className="text-xs font-semibold text-text-muted block mb-1">Ghi chú</label>
              <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ghi chú đơn hàng..." rows={2}
                className="w-full bg-bg-app border border-border-muted rounded-lg px-3 py-2 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none resize-none" />
            </div>

            {submitError && <p className="text-xs text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">❌ {submitError}</p>}

            <div className="flex gap-3 pt-2">
              <button onClick={() => navigate('/orders')} className="flex-1 py-2.5 bg-bg-app border border-border-muted rounded-xl text-sm font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer">Huỷ</button>
              <button onClick={handleSubmit} disabled={!cart.length || submitting}
                className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                {submitting ? <><Loader2 size={14} className="animate-spin" /> Đang tạo...</> : <><Plus size={14} /> Tạo đơn hàng</>}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Nav — Step Navigation (NON-FIXED to avoid overlap) */}
      <div className="lg:hidden mt-6 mb-20 sticky bottom-16 z-40 bg-bg-sidebar/95 backdrop-blur-xl border border-border-muted rounded-xl p-3 shadow-xl space-y-2">
        {submitError && <p className="text-xs text-red-400 bg-red-500/10 px-3 py-2 rounded-lg text-center font-medium">❌ {submitError}</p>}
        <div className="flex gap-2">
          {mobileStep > 1 && (
            <button onClick={() => setMobileStep(mobileStep - 1)}
              className="flex items-center justify-center gap-1 px-4 py-3 bg-bg-app border border-border-muted rounded-xl text-xs font-semibold text-text-muted active:scale-95 transition-transform cursor-pointer">
              <ChevronLeft size={14} /> Quay lại
            </button>
          )}
          {mobileStep < 3 ? (
            <button onClick={() => setMobileStep(mobileStep + 1)}
              className="flex-1 flex items-center justify-center gap-1 py-3 bg-primary text-black text-sm font-bold rounded-xl active:scale-95 transition-transform cursor-pointer">
              Tiếp theo <ChevronRight size={14} />
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={!cart.length || submitting}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary text-black text-sm font-bold rounded-xl active:scale-95 transition-transform cursor-pointer disabled:opacity-50">
              {submitting ? <><Loader2 size={14} className="animate-spin" /> Đang tạo...</> : <><ShoppingCart size={14} /> 🛒 Tạo đơn hàng</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
