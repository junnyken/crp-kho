import { X, Printer, Share2 } from 'lucide-react';
import { formatVND, formatDate } from '../../utils/format';

interface ReceiptModalProps {
  order: any;
  items: any[];
  onClose: () => void;
}

export default function ReceiptModal({ order, items, onClose }: ReceiptModalProps) {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const isVietQR = order.payment_method === 'QR';
  const qrUrl = isVietQR 
    ? `https://img.vietqr.io/image/VCB-1047204934-print.png?amount=${order.total_amount}&addInfo=${order.code || order.id.substring(0, 8)}&accountName=VU%20THI%20TUYET%20LAN`
    : null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-[400px] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header - Screen only */}
        <div className="bg-bg-sidebar p-4 flex items-center justify-between print:hidden">
          <h3 className="font-bold text-white text-lg">Thanh toán thành công</h3>
          <button onClick={onClose} className="text-text-muted hover:text-white"><X size={20} /></button>
        </div>

        {/* Receipt content - Will be printed */}
        <div id="receipt-content" className="p-6 bg-white text-black flex-1 overflow-y-auto receipt-print">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold uppercase">TapHoa Pro</h2>
            <p className="text-sm text-gray-600">Đ/c: Cửa hàng Tạp Hóa</p>
            <p className="text-sm text-gray-600">SĐT: 0909.xxx.xxx</p>
            <h3 className="text-xl font-bold mt-4">HOÁ ĐƠN BÁN LẺ</h3>
            <p className="text-xs text-gray-500 mt-1">Số: {order.code || order.id.substring(0, 8)}</p>
            <p className="text-xs text-gray-500">Ngày: {formatDate(order.created_at || new Date().toISOString())}</p>
          </div>

          <table className="w-full text-sm mb-4">
            <thead>
              <tr className="border-b border-gray-300 border-dashed">
                <th className="text-left py-2">Sản phẩm</th>
                <th className="text-center py-2">SL</th>
                <th className="text-right py-2">TT</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={idx} className="border-b border-gray-100">
                  <td className="py-2 pr-2">
                    <p className="font-medium">{item.products?.name || item.name || 'Sản phẩm'}</p>
                    <p className="text-xs text-gray-500">{formatVND(item.sale_price)}</p>
                  </td>
                  <td className="text-center py-2 align-top font-medium">{item.quantity}</td>
                  <td className="text-right py-2 align-top font-bold">{formatVND(item.quantity * item.sale_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-gray-300 border-dashed pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Tổng cộng:</span>
              <span className="font-bold">{formatVND(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <span>Giảm giá:</span>
                <span>-{formatVND(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold mt-2">
              <span>THANH TOÁN:</span>
              <span>{formatVND(order.total_amount)}</span>
            </div>
          </div>

          <div className="border-t border-gray-300 border-dashed mt-4 pt-4 text-sm">
            <div className="flex justify-between">
              <span>Hình thức:</span>
              <span className="font-bold">{order.payment_method}</span>
            </div>
            {order.payment_method === 'Tiền mặt' && order.cash_received && (
              <>
                <div className="flex justify-between mt-1">
                  <span>Khách đưa:</span>
                  <span>{formatVND(order.cash_received)}</span>
                </div>
                <div className="flex justify-between mt-1">
                  <span>Tiền thối:</span>
                  <span>{formatVND(order.change_amount || (order.cash_received - order.total_amount))}</span>
                </div>
              </>
            )}
          </div>

          {qrUrl && (
            <div className="mt-6 flex flex-col items-center justify-center">
              <p className="text-xs mb-2 font-bold text-center">Mã QR Thanh Toán</p>
              <img src={qrUrl} alt="VietQR" className="w-48 h-48 border rounded-lg p-2" />
            </div>
          )}

          <div className="text-center mt-8 space-y-1">
            <p className="font-bold">CẢM ƠN QUÝ KHÁCH & HẸN GẶP LẠI!</p>
            <p className="text-xs text-gray-500">Hàng mua rồi miễn đổi trả</p>
          </div>
        </div>

        {/* Footer Actions - Screen only */}
        <div className="bg-gray-100 p-4 flex gap-3 print:hidden">
          <button 
            onClick={onClose}
            className="flex-1 py-3 bg-white text-gray-700 font-bold rounded-xl border border-gray-300 hover:bg-gray-50"
          >
            Bỏ qua
          </button>
          <button 
            onClick={handlePrint}
            className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30"
          >
            <Printer size={20} /> In Hoá Đơn
          </button>
        </div>
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #receipt-content, #receipt-content * {
            visibility: visible;
          }
          #receipt-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
}
