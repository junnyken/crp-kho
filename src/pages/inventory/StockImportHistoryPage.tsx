import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Plus, Eye, DollarSign, Loader2 } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import DateRangePicker, { getPresetRange } from '../../components/ui/DateRangePicker';
import { formatVND, formatDate, relativeTime } from '../../utils/format';
import { getStockImports } from '../../services/inventory.service.js';

export default function StockImportHistoryPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [payFilter, setPayFilter] = useState('all');
  
  // Date range filter
  const [initFrom, initTo] = getPresetRange('30d');
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  
  const [loading, setLoading] = useState(true);
  const [imports, setImports] = useState<any[]>([]);

  const fetchImports = useCallback(async () => {
    setLoading(true);
    try {
      const filters: any = { limit: 100 };
      if (search.trim()) filters.search = search;
      if (payFilter !== 'all') filters.payment_status = payFilter;
      if (dateFrom) filters.date_from = dateFrom;
      if (dateTo) filters.date_to = dateTo + 'T23:59:59';
      
      const { success, data } = await getStockImports(filters);
      if (success && data) {
        setImports(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, payFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchImports();
  }, [fetchImports]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/inventory')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Kho hàng</button>
          <h1 className="text-xl font-bold text-text-main">Lịch sử nhập kho</h1>
        </div>
        <button onClick={() => navigate('/inventory/imports/new')} className="btn-primary flex items-center gap-1.5 !text-xs !py-2"><Plus size={13} /> Nhập kho mới</button>
      </div>

      {/* Date Range */}
      <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />

      <div className="card !py-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 min-w-0 w-full sm:w-auto">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') fetchImports(); }} placeholder="Tìm mã nhập..."
            className="w-full pl-9 pr-3 py-2 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
        </div>
        <div className="flex gap-1 flex-wrap">{['all', 'Chưa thanh toán', 'Thanh toán một phần', 'Đã thanh toán'].map(f => (
          <button key={f} onClick={() => setPayFilter(f)} className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${payFilter === f ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>
            {f === 'all' ? 'Tất cả' : f === 'Chưa thanh toán' ? 'Chưa TT' : f === 'Thanh toán một phần' ? 'Một phần' : 'Đã TT'}
          </button>
        ))}</div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-20">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto min-h-[150px]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-muted/50">
                  <th className="text-left px-5 py-3 font-semibold text-text-muted whitespace-nowrap">Mã nhập</th>
                  <th className="text-left px-3 py-3 font-semibold text-text-muted whitespace-nowrap">Nhà cung cấp</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted whitespace-nowrap">Số SP</th>
                  <th className="text-right px-3 py-3 font-semibold text-text-muted whitespace-nowrap">Tổng tiền</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted whitespace-nowrap">Thanh toán</th>
                  <th className="text-right px-3 py-3 font-semibold text-text-muted whitespace-nowrap">Còn nợ</th>
                  <th className="text-right px-3 py-3 font-semibold text-text-muted whitespace-nowrap">Ngày nhập</th>
                  <th className="text-center px-5 py-3 font-semibold text-text-muted w-20">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {imports.length === 0 && <tr><td colSpan={8} className="text-center py-10 text-text-muted text-sm">Không có phiếu nhập nào</td></tr>}
                {imports.map(imp => {
                  const debt = (imp.total_cost || 0) - (imp.paid_amount || 0);
                  return (
                    <tr key={imp.id} className={`border-b border-border-muted/30 hover:bg-bg-app/30 transition-colors cursor-pointer ${imp.payment_status !== 'Đã thanh toán' ? 'bg-warning/[0.03]' : ''}`} onClick={() => navigate(`/inventory/imports/${imp.id}`)}>
                      <td className="px-5 py-3 font-mono text-xs text-primary font-bold">{imp.code || imp.id.substring(0,8)}</td>
                      <td className="px-3 py-3 text-sm text-text-main max-w-[150px] truncate" title={imp.supplier_name}>{imp.supplier_name || '—'}</td>
                      <td className="px-3 py-3 text-center text-xs text-text-muted">{imp.item_count || 0}</td>
                      <td className="px-3 py-3 text-right font-bold text-text-main whitespace-nowrap">{formatVND(imp.total_cost || 0)}</td>
                      <td className="px-3 py-3 text-center"><StatusBadge status={imp.payment_status || 'Chưa thanh toán'} type="payment" /></td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{debt > 0 ? <span className="text-warning font-bold">{formatVND(debt)}</span> : <span className="text-text-muted/40">—</span>}</td>
                      <td className="px-3 py-3 text-right text-xs text-text-muted whitespace-nowrap">{relativeTime(imp.created_at)}</td>
                      <td className="px-5 py-3 text-center" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => navigate(`/inventory/imports/${imp.id}`)} className="p-1.5 rounded-lg hover:bg-bg-app cursor-pointer"><Eye size={12} className="text-text-muted" /></button>
                          {imp.payment_status !== 'Đã thanh toán' && <button onClick={() => navigate(`/inventory/imports/${imp.id}`)} className="p-1.5 rounded-lg hover:bg-success/10 cursor-pointer"><DollarSign size={12} className="text-success" /></button>}
                        </div>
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
  );
}
