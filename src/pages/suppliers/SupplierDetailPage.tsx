import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit, Phone, Mail, MapPin, CreditCard, FileText, Package, DollarSign, CalendarDays, Hash, Eye } from 'lucide-react';
import StatsCard from '../../components/ui/StatsCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatVND, formatDate, relativeTime } from '../../utils/format';
import { getSupplierById } from '../../services/supplier.service.js';

export default function SupplierDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [supplier, setSupplier] = useState<any>(null);
  const [detail, setDetail] = useState<any>({
    imports: [],
    top_products: [],
    stats: { total_imports: 0, total_purchased: 0, pending_payment: 0 }
  });

  const loadSupplier = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { success, data } = await getSupplierById(id);
      if (success && data) {
        setSupplier(data);
        setDetail({
          imports: data.import_history || [],
          top_products: data.top_products || [],
          stats: data.stats || { total_imports: 0, total_purchased: 0, pending_payment: 0 }
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSupplier();
  }, [loadSupplier]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!supplier) return <div className="text-center py-20 text-text-muted">Không tìm thấy NCC</div>;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/suppliers')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Nhà cung cấp</button>
          <h1 className="text-xl font-bold text-text-main">{supplier.name}</h1>
        </div>
        <button className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-primary cursor-pointer"><Edit size={12} /> Chỉnh sửa</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Profile */}
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><Package size={22} className="text-primary" /></div>
              <div><h2 className="text-base font-bold text-text-main">{supplier.name}</h2>{supplier.contact_name && <p className="text-xs text-text-muted">{supplier.contact_name}</p>}</div>
            </div>
            <div className="space-y-2.5 text-xs text-text-muted">
              {supplier.phone && <div className="flex items-center gap-2.5"><Phone size={12} className="text-primary shrink-0" /> {supplier.phone}</div>}
              {supplier.email && <div className="flex items-center gap-2.5"><Mail size={12} className="text-primary shrink-0" /> {supplier.email}</div>}
              {supplier.address && <div className="flex items-center gap-2.5"><MapPin size={12} className="text-primary shrink-0" /> {supplier.address}</div>}
              {supplier.tax_code && <div className="flex items-center gap-2.5"><Hash size={12} className="text-primary shrink-0" /> MST: {supplier.tax_code}</div>}
              {(supplier.bank_account && supplier.bank_name) && <div className="flex items-center gap-2.5"><CreditCard size={12} className="text-primary shrink-0" /> {supplier.bank_account} — {supplier.bank_name}</div>}
              {supplier.payment_terms && <div className="flex items-center gap-2.5"><CalendarDays size={12} className="text-primary shrink-0" /> {supplier.payment_terms}</div>}
            </div>
            {supplier.note && <p className="mt-3 text-xs text-text-muted italic border-t border-border-muted/50 pt-2"><FileText size={10} className="inline mr-1" />{supplier.note}</p>}
          </div>
        </div>

        {/* Right: Stats + History */}
        <div className="lg:col-span-2 space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <StatsCard icon={DollarSign} title="Tổng nhập" value={formatVND(detail.stats.total_purchased)} />
            <StatsCard icon={Package} title="Số lần nhập" value={detail.stats.total_imports} />
            <StatsCard icon={DollarSign} title="Còn nợ NCC" value={formatVND(detail.stats.pending_payment)} iconColor={detail.stats.pending_payment > 0 ? 'text-warning' : 'text-success'} />
          </div>

          {/* Import History */}
          <div className="card !p-0 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-border-muted/50">
              <h3 className="text-sm font-semibold text-text-main">Lịch sử nhập kho {detail.imports.length > 0 && `(Gần đây)`}</h3>
              <button onClick={() => navigate(`/inventory/imports?supplier=${id}`)} className="text-[10px] text-primary font-semibold hover:underline cursor-pointer">Xem tất cả →</button>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-muted/50">
                  <th className="text-left px-5 py-2 font-semibold text-text-muted text-xs">Mã nhập</th>
                  <th className="text-left px-3 py-2 font-semibold text-text-muted text-xs">Trạng thái</th>
                  <th className="text-right px-3 py-2 font-semibold text-text-muted text-xs">Tổng tiền</th>
                  <th className="text-center px-3 py-2 font-semibold text-text-muted text-xs">Thanh toán</th>
                  <th className="text-right px-5 py-2 font-semibold text-text-muted text-xs">Ngày</th>
                </tr>
              </thead>
              <tbody>
                {detail.imports.length === 0 && <tr><td colSpan={5} className="text-center py-6 text-text-muted text-xs">Chưa có phiếu nhập nào</td></tr>}
                {detail.imports.map((imp: any) => (
                  <tr key={imp.id} onClick={() => navigate(`/inventory/imports/${imp.id}`)} className="border-b border-border-muted/30 hover:bg-bg-app/50 cursor-pointer transition-colors">
                    <td className="px-5 py-2.5 font-mono text-xs text-primary font-bold">{imp.code || imp.id.substring(0,8)}</td>
                    <td className="px-3 py-2.5 text-xs text-text-muted"><StatusBadge status={imp.status || 'Đang chờ'} type="order" /></td>
                    <td className="px-3 py-2.5 text-right font-bold text-text-main text-xs">{formatVND(imp.total_cost || 0)}</td>
                    <td className="px-3 py-2.5 text-center"><StatusBadge status={imp.payment_status || 'Chưa thanh toán'} type="payment" /></td>
                    <td className="px-5 py-2.5 text-right text-[10px] text-text-muted">{relativeTime(imp.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Top Products */}
          <div className="card">
            <h3 className="text-sm font-semibold text-text-main mb-3">Sản phẩm nhập nhiều nhất</h3>
            <div className="space-y-2">
              {detail.top_products.length === 0 && <p className="text-xs text-text-muted text-center py-4">Chưa có số liệu sản phẩm nhập</p>}
              {detail.top_products.map((p: any, i: number) => (
                <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-bg-app transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-bg-app border border-border-muted flex items-center justify-center shrink-0 overflow-hidden">
                    {p.product_image ? <img src={p.product_image} className="w-full h-full object-cover" /> : <Package size={12} className="text-text-muted/50" />}
                  </div>
                  <div className="flex-1 min-w-0"><p className="text-xs font-medium text-text-main truncate max-w-[200px]" title={p.product_name}>{p.product_name}</p><p className="text-[9px] text-text-muted font-mono">{p.product_sku}</p></div>
                  <span className="text-xs font-bold text-primary">{p.total_quantity} SP</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
