import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Phone, MapPin, FileText, DollarSign, Loader2 } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatVND, formatDate } from '../../utils/format';
import { getStockImportById, updateImportPayment } from '../../services/inventory.service.js';

export default function StockImportDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [imp, setImp] = useState<any>(null);
  const [paying, setPaying] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { success, data } = await getStockImportById(id);
      if (success) setImp(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handlePayment = async () => {
    if (!imp || imp.total_cost <= imp.paid_amount) return;
    const confirm = window.confirm(`Xác nhận thanh toán ${formatVND(imp.total_cost - imp.paid_amount)} cho đơn nhập kho này?`);
    if (!confirm) return;
    
    setPaying(true);
    try {
      const { success } = await updateImportPayment(imp.id, imp.total_cost);
      if (success) {
        fetchDetail();
      } else {
        alert('Có lỗi xảy ra khi cập nhật thanh toán');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  if (!imp) {
    return <div className="text-center py-20 text-text-muted">Không tìm thấy phiếu nhập</div>;
  }

  const supplier = imp.suppliers;
  const debt = (imp.total_cost || 0) - (imp.paid_amount || 0);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/inventory/imports')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Nhập kho</button>
          <h1 className="text-xl font-bold text-text-main">{imp.code || imp.id.substring(0,8)}</h1>
          <StatusBadge status={imp.status === 'Hoàn thành' ? 'completed' : 'pending'} type="order" />
        </div>
        <button className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-text-main cursor-pointer"><Printer size={13} /> In phiếu nhập</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Items */}
        <div className="lg:col-span-2">
          <div className="card !p-0 overflow-hidden">
            <div className="px-5 py-3 border-b border-border-muted/50"><h3 className="text-sm font-semibold text-text-main">Chi tiết hàng nhập</h3></div>
            <div className="overflow-x-auto min-h-[150px]">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-muted/50">
                    <th className="text-left px-5 py-2.5 font-semibold text-text-muted">Sản phẩm</th>
                    <th className="text-left px-3 py-2.5 font-semibold text-text-muted">SKU</th>
                    <th className="text-center px-3 py-2.5 font-semibold text-text-muted">ĐVT</th>
                    <th className="text-center px-3 py-2.5 font-semibold text-text-muted">Số lượng</th>
                    <th className="text-right px-3 py-2.5 font-semibold text-text-muted">Giá vốn</th>
                    <th className="text-right px-5 py-2.5 font-semibold text-text-muted">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {imp.items.map((item: any, i: number) => (
                    <tr key={i} className="border-b border-border-muted/30">
                      <td className="px-5 py-3 font-medium text-text-main">{item.product_name || 'Sản phẩm'}</td>
                      <td className="px-3 py-3 text-xs font-mono text-text-muted">{item.product_sku || '—'}</td>
                      <td className="px-3 py-3 text-center text-xs text-text-muted">{item.product_unit || 'cái'}</td>
                      <td className="px-3 py-3 text-center font-bold text-text-main">{item.quantity}</td>
                      <td className="px-3 py-3 text-right text-xs text-text-muted">{formatVND(item.cost_price || 0)}</td>
                      <td className="px-5 py-3 text-right font-bold text-text-main">{formatVND(item.subtotal || item.quantity * item.cost_price)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border-muted">
                    <td colSpan={5} className="px-5 py-3 text-right text-sm font-semibold text-text-muted">Tổng tiền nhập:</td>
                    <td className="px-5 py-3 text-right text-lg font-bold text-primary">{formatVND(imp.total_cost || 0)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Info */}
        <div className="space-y-4">
          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-text-main">Nhà cung cấp</h3>
            {supplier ? (
              <div className="space-y-2 text-xs text-text-muted">
                <p className="text-sm font-semibold text-text-main">{supplier.name}</p>
                {supplier.phone && <p className="flex items-center gap-2"><Phone size={11} /> {supplier.phone}</p>}
                {supplier.address && <p className="flex items-center gap-2"><MapPin size={11} /> {supplier.address}</p>}
                <button onClick={() => navigate(`/suppliers/${supplier.id}`)} className="text-primary text-[10px] font-semibold hover:underline cursor-pointer">Xem hồ sơ NCC →</button>
              </div>
            ) : <p className="text-xs text-text-muted">Nhập không qua NCC</p>}
            <div className="border-t border-border-muted/50 pt-2 space-y-1.5 text-xs text-text-muted">
              <p>📅 Ngày nhập: {formatDate(imp.created_at)}</p>
              <p>👤 Nhân viên: {imp.staff_name || 'Hệ thống'}</p>
              {imp.note && <p className="flex items-start gap-1"><FileText size={11} className="shrink-0 mt-0.5" /> <span className="flex-1">{imp.note}</span></p>}
            </div>
          </div>

          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-text-main">Thanh toán</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-text-muted text-xs">Tổng tiền:</span><span className="font-bold text-text-main">{formatVND(imp.total_cost || 0)}</span></div>
              <div className="flex justify-between"><span className="text-text-muted text-xs">Đã trả:</span><span className="font-bold text-success">{formatVND(imp.paid_amount || 0)}</span></div>
              {debt > 0 && <div className="flex justify-between"><span className="text-text-muted text-xs">Còn nợ NCC:</span><span className="font-bold text-warning">{formatVND(debt)}</span></div>}
            </div>
            <StatusBadge status={imp.payment_status || 'Chưa thanh toán'} type="payment" />
            {debt > 0 && <button onClick={handlePayment} disabled={paying} className="w-full btn-primary !py-2 !text-xs flex items-center justify-center gap-1 disabled:opacity-50"><DollarSign size={12} /> {paying ? 'Đang xử lý...' : 'Ghi nhận thanh toán'}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
