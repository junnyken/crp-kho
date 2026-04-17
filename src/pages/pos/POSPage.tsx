import { useEffect, useState, useCallback, useRef } from 'react';
import supabase from '../../lib/supabaseClient';
import { usePOSStore } from '../../store/posStore';
import { useAuthStore } from '../../store/authStore';
import { createPOSOrder } from '../../services/pos.service';
import POSProductGrid from '../../components/pos/POSProductGrid';
import POSCartPanel from '../../components/pos/POSCartPanel';
import ReceiptModal from '../../components/pos/ReceiptModal';
// Simple toast fallback (no external dependency)
const toast = {
  success: (msg: string) => console.log('✅', msg),
  error: (msg: string) => console.error('❌', msg),
};

export default function POSPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Checkout & Receipt state
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<{order: any, items: any[]} | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const { addItem, items, paymentMethod, cashReceived, discount, clearCart } = usePOSStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('products')
      .select('*, categories(name)')
      .eq('is_active', true)
      .order('name');
    setProducts(data || []);
    setLoading(false);
  };

  const handleAddProduct = useCallback((product: any) => {
    addItem({
      product_id: product.id,
      name: product.name,
      sku: product.sku,
      quantity: 1,
      sale_price: product.price_single || product.sale_price,
      cost_price: product.cost_single || product.cost_price,
      unit: product.unit_single || product.unit,
      unit_box: product.unit_box,
      qty_per_box: product.qty_per_box,
      price_box: product.price_box,
      unit_pack: product.unit_pack,
      qty_per_pack: product.qty_per_pack,
      price_pack: product.price_pack,
    });
    toast.success(`Đã thêm ${product.name}`);
  }, [addItem]);

  // Lắng nghe máy quét mã vạch (Global Keydown)
  // Máy quét sẽ gõ số rất nhanh và kết thúc bằng phím Enter
  useEffect(() => {
    let barcodeBuffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      // Bỏ qua nếu đang focus vào input hoặc textarea (trừ input search trong grid)
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        // Nếu focus search box thì để Grid handle tự tìm, không overlap logic
        return;
      }

      const currentTime = Date.now();
      // Reset buffer nếu quá thời gian gõ (máy quét gõ cực nhanh, người gõ sẽ chậm hơn > 50ms)
      if (currentTime - lastKeyTime > 100) {
        barcodeBuffer = '';
      }
      lastKeyTime = currentTime;

      if (e.key === 'Enter') {
        if (barcodeBuffer.length > 3) { // Mã vạch thông thường dài > 3
          // Tìm sp theo barcode
          const found = products.find(p => p.barcode === barcodeBuffer);
          if (found) {
            handleAddProduct(found);
            barcodeBuffer = '';
          } else {
            toast.error(`Không tìm thấy sản phẩm mã: ${barcodeBuffer}`);
            barcodeBuffer = '';
          }
        }
      } else if (e.key.length === 1) {
        barcodeBuffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [products, handleAddProduct]);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    
    setIsProcessing(true);
    const subtotal = items.reduce((s, i) => s + (i.quantity * i.sale_price), 0);
    const totalAmount = Math.max(subtotal - discount, 0);
    const payload = {
      created_by: user?.id || 'u-001',
      customer_id: selectedCustomerId || null,
      items,
      payment_method: paymentMethod,
      discount,
      paid_amount: totalAmount,
      cash_received: paymentMethod === 'Tiền mặt' ? cashReceived : null,
      change_amount: paymentMethod === 'Tiền mặt' ? Math.max(0, cashReceived - totalAmount) : null,
      order_type: 'retail',
    };

    const res = await createPOSOrder(payload);
    
    if (res.success) {
      toast.success('Thanh toán thành công!');
      setCompletedOrder({
        order: res.data?.order,
        items: items // pass current cart items to receipt
      });
      clearCart();
    } else {
      toast.error('Lỗi khi thanh toán: ' + res.message);
    }
    setIsProcessing(false);
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-bg-app overflow-hidden">
      {/* Left Area - Grid (70%) */}
      <div className="flex-1 overflow-hidden h-[60vh] lg:h-full">
        <POSProductGrid 
          products={products} 
          onAdd={handleAddProduct} 
          searchTerm={searchTerm} 
          setSearchTerm={setSearchTerm} 
        />
      </div>

      {/* Right Area - Cart (30%) */}
      <div className="w-full lg:w-[400px] xl:w-[450px] shrink-0 h-[40vh] lg:h-full border-t lg:border-t-0 lg:border-l border-gray-200 shadow-2xl z-10 bg-white">
        <POSCartPanel onCheckout={handleCheckout} onCustomerChange={setSelectedCustomerId} />
      </div>

      {/* Loading Overlay */}
      {isProcessing && (
        <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-2xl flex flex-col items-center gap-4 border border-gray-200 shadow-2xl">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="font-bold text-text-main tracking-widest">ĐANG XỬ LÝ...</p>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {completedOrder && (
        <ReceiptModal 
          order={completedOrder.order} 
          items={completedOrder.items} 
          onClose={() => setCompletedOrder(null)} 
        />
      )}
    </div>
  );
}
