import { Trash2, ShoppingCart, Plus, Minus, CreditCard, Banknote, QrCode, Users, Search, X } from 'lucide-react';
import { usePOSStore } from '../../store/posStore';
import { formatVND } from '../../utils/format';
import { useState, useEffect, useRef } from 'react';
import supabase from '../../lib/supabaseClient';

interface POSCartPanelProps {
  onCheckout: () => void;
  onCustomerChange?: (customerId: string | null) => void;
}

export default function POSCartPanel({ onCheckout, onCustomerChange }: POSCartPanelProps) {
  const { items, updateQuantity, removeItem, paymentMethod, setPaymentMethod, cashReceived, setCashReceived, getSubtotal, getTotal, clearCart } = usePOSStore();
  const subtotal = getSubtotal();
  const total = getTotal();

  // Customer selection
  const [showCustSearch, setShowCustSearch] = useState(false);
  const [custSearchTerm, setCustSearchTerm] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [custLoading, setCustLoading] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showCustSearch) return;
    const timer = setTimeout(async () => {
      if (custSearchTerm.trim().length < 1) { setCustomers([]); return; }
      setCustLoading(true);
      const { data } = await supabase
        .from('customers')
        .select('id, full_name, phone, rank, total_spent')
        .or(`full_name.ilike.%${custSearchTerm}%,phone.ilike.%${custSearchTerm}%`)
        .limit(8);
      setCustomers(data || []);
      setCustLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [custSearchTerm, showCustSearch]);

  useEffect(() => {
    if (showCustSearch) searchRef.current?.focus();
  }, [showCustSearch]);

  const handleCashChange = (val: string) => {
    const numeric = parseInt(val.replace(/\D/g, '')) || 0;
    setCashReceived(numeric);
  };

  const rankColor: Record<string, string> = {
    'Kim cương': 'text-cyan-400',
    'Vàng': 'text-yellow-500',
    'Bạc': 'text-gray-400',
    'Đồng': 'text-orange-500',
  };

  return (
    <div className="flex flex-col h-full bg-white p-4 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <h2 className="text-lg font-bold text-text-main flex items-center gap-2">
          <ShoppingCart size={22} className="text-primary" /> Giỏ hàng
        </h2>
        {items.length > 0 && (
          <button onClick={clearCart} className="text-text-muted hover:text-danger text-sm cursor-pointer">Xoá tất cả</button>
        )}
      </div>

      {/* Customer Selector */}
      <div className="mb-3 shrink-0">
        {selectedCustomer ? (
          <div className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                {selectedCustomer.full_name?.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-text-main">{selectedCustomer.full_name}</p>
                <p className="text-[10px] text-text-muted">{selectedCustomer.phone} · <span className={rankColor[selectedCustomer.rank] || 'text-text-muted'}>{selectedCustomer.rank || 'Đồng'}</span></p>
              </div>
            </div>
            <button onClick={() => { setSelectedCustomer(null); onCustomerChange?.(null); }} className="p-1 hover:bg-gray-200 rounded-lg cursor-pointer"><X size={14} className="text-text-muted" /></button>
          </div>
        ) : (
          <div className="relative">
            <button onClick={() => setShowCustSearch(!showCustSearch)} 
              className="w-full flex items-center justify-center gap-2 p-2.5 border-2 border-dashed border-gray-200 rounded-xl text-sm text-text-muted hover:border-primary/50 hover:text-primary transition-colors cursor-pointer">
              <Users size={14} /> Chọn khách hàng
            </button>
            {showCustSearch && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-50 p-2">
                <div className="relative mb-2">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input ref={searchRef} value={custSearchTerm} onChange={e => setCustSearchTerm(e.target.value)}
                    placeholder="Tìm tên, SĐT..."
                    className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:border-primary focus:outline-none"
                    onKeyDown={e => { if (e.key === 'Escape') setShowCustSearch(false); }}
                  />
                </div>
                <div className="max-h-48 overflow-y-auto space-y-0.5">
                  {custLoading && <p className="text-center py-3 text-xs text-text-muted">Đang tìm...</p>}
                  {!custLoading && custSearchTerm && customers.length === 0 && (
                    <p className="text-center py-3 text-xs text-text-muted">Không tìm thấy</p>
                  )}
                  {customers.map(c => (
                    <button key={c.id} onClick={() => { setSelectedCustomer(c); onCustomerChange?.(c.id); setShowCustSearch(false); setCustSearchTerm(''); }}
                      className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer text-left">
                      <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-text-muted shrink-0">
                        {c.full_name?.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-main truncate">{c.full_name}</p>
                        <p className="text-[10px] text-text-muted">{c.phone}</p>
                      </div>
                      <span className={`text-[10px] font-semibold ml-auto shrink-0 ${rankColor[c.rank] || ''}`}>{c.rank || 'Đồng'}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Item List */}
      <div className="flex-1 overflow-y-auto min-h-[150px] shrink-0 space-y-2 pr-1 mb-4">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-text-muted">
            <ShoppingCart size={48} className="mb-2 opacity-20" />
            <p>Chưa có sản phẩm</p>
          </div>
        ) : (
          items.map(item => (
            <div key={item.product_id} className="bg-gray-50 border border-gray-200 p-3 rounded-xl flex flex-col gap-2 relative">
              <div className="flex justify-between items-start gap-2 pr-6">
                <span className="text-base font-semibold text-text-main">{item.name}</span>
                <span className="text-base font-bold text-primary shrink-0">{formatVND(item.sale_price * item.quantity)}</span>
              </div>
              <p className="text-sm text-text-muted">{formatVND(item.sale_price)} / {item.unit}</p>
              
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-center bg-white rounded-lg border border-gray-200">
                  <button onClick={() => updateQuantity(item.product_id, Math.max(1, item.quantity - 1))} className="p-2 hover:text-primary cursor-pointer"><Minus size={14} /></button>
                  <span className="w-10 text-center text-base font-bold">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.product_id, item.quantity + 1)} className="p-2 hover:text-primary cursor-pointer"><Plus size={14} /></button>
                </div>

                {item.qty_per_pack && item.qty_per_pack > 1 && (
                  <button onClick={() => updateQuantity(item.product_id, item.quantity + item.qty_per_pack!)} className="px-2 py-1 bg-gray-100 text-xs rounded-lg hover:bg-orange-50 hover:text-primary transition-colors cursor-pointer">
                    +lốc
                  </button>
                )}
                {item.qty_per_box && item.qty_per_box > 1 && (
                  <button onClick={() => updateQuantity(item.product_id, item.quantity + item.qty_per_box!)} className="px-2 py-1 bg-gray-100 text-xs rounded-lg hover:bg-orange-50 hover:text-primary transition-colors cursor-pointer">
                    +thùng
                  </button>
                )}
              </div>

              <button onClick={() => removeItem(item.product_id)} className="absolute top-3 right-3 text-text-muted hover:text-danger cursor-pointer">
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Payment Summary */}
      <div className="mt-auto border-t border-gray-200 pt-4 space-y-3 shrink-0">
        <div className="flex justify-between text-sm text-text-muted">
          <span>Tổng tiền ({items.reduce((s, i) => s + i.quantity, 0)} SP)</span>
          <span>{formatVND(subtotal)}</span>
        </div>
        <div className="flex justify-between text-2xl font-bold text-primary">
          <span>Thanh toán</span>
          <span>{formatVND(total)}</span>
        </div>

        {/* Payment Methods */}
        <div className="grid grid-cols-3 gap-2 mt-2">
          {['Tiền mặt', 'QR', 'Chuyển khoản'].map(m => (
            <button 
              key={m} 
              onClick={() => setPaymentMethod(m)}
              className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                paymentMethod === m ? 'border-primary bg-orange-50 text-primary' : 'border-gray-200 text-text-muted hover:border-primary'
              }`}
            >
              {m === 'Tiền mặt' ? <Banknote size={16} /> : m === 'QR' ? <QrCode size={16} /> : <CreditCard size={16} />}
              {m}
            </button>
          ))}
        </div>

        {/* Cash Received Input */}
        {paymentMethod === 'Tiền mặt' && (
          <div className="mt-3">
            <label className="text-xs text-text-muted mb-1 block">Khách đưa</label>
            <input 
              type="text" 
              value={cashReceived > 0 ? new Intl.NumberFormat('vi-VN').format(cashReceived) : ''}
              onChange={(e) => handleCashChange(e.target.value)}
              placeholder="Nhập số tiền..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-text-main font-bold"
            />
            {cashReceived >= total && (
              <div className="flex justify-between mt-2 text-sm text-success">
                <span>Tiền thối:</span>
                <span className="font-bold">{formatVND(cashReceived - total)}</span>
              </div>
            )}
          </div>
        )}

        {/* Checkout Button */}
        <button 
          onClick={onCheckout}
          disabled={items.length === 0}
          className="w-full btn-primary py-4 mt-2 text-lg"
        >
          THANH TOÁN
        </button>
      </div>
    </div>
  );
}
