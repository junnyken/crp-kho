import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, FileSpreadsheet, Package, Loader2 } from 'lucide-react';
import { formatVND, relativeTime } from '../../utils/format';
import DateRangePicker, { getPresetRange } from '../../components/ui/DateRangePicker';
import { getStockMovements } from '../../services/inventory.service.js';
import { exportMovementsToExcel } from '../../utils/exportExcel';

type MovementType = 'import' | 'sale' | 'adjust_add' | 'adjust_sub' | 'damage' | 'return';
const typeConfig: Record<MovementType, { label: string; color: string; icon: string; inbound: boolean }> = {
  import:     { label: 'Nhập kho',       color: 'bg-emerald-900/30 text-emerald-400 border-emerald-500/30', icon: '↑', inbound: true },
  sale:       { label: 'Bán hàng',       color: 'bg-red-900/30 text-red-400 border-red-500/30',             icon: '↓', inbound: false },
  adjust_add: { label: 'Điều chỉnh +',   color: 'bg-blue-900/30 text-blue-400 border-blue-500/30',          icon: '↑', inbound: true },
  adjust_sub: { label: 'Điều chỉnh -',   color: 'bg-amber-900/30 text-amber-400 border-amber-500/30',       icon: '↓', inbound: false },
  damage:     { label: 'Hàng hỏng',      color: 'bg-gray-800 text-gray-400 border-gray-600/30',             icon: '↓', inbound: false },
  return:     { label: 'Trả hàng',       color: 'bg-purple-900/30 text-purple-400 border-purple-500/30',     icon: '↑', inbound: true },
};

export default function StockMovementsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  
  // Date range filter
  const [initFrom, initTo] = getPresetRange('30d');
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  
  const [loading, setLoading] = useState(true);
  const [movements, setMovements] = useState<any[]>([]);

  const fetchMovements = useCallback(async () => {
    setLoading(true);
    try {
      const filters: any = { limit: 100 };
      
      if (dateFrom) filters.date_from = dateFrom;
      if (dateTo) filters.date_to = dateTo + 'T23:59:59';
      
      // Since API doesn't have text search fully implemented yet, we fetch all and filter client side
      // Or if the API supports it we pass it: 
      // filters.search = search... (Wait, getStockMovements doesn't explicitly have search by text, so we'll filter client side for now just in case)
      
      let typesToFetch: string[] | undefined;
      if (typeFilter !== 'all') {
        if (typeFilter === 'adjust') typesToFetch = ['adjust_add', 'adjust_sub'];
        else typesToFetch = [typeFilter];
        filters.types = typesToFetch;
      }

      const { success, data } = await getStockMovements(filters);
      if (success && data) {
        setMovements(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  const filtered = useMemo(() => {
    if (!search.trim()) return movements;
    const q = search.toLowerCase();
    return movements.filter(m => 
      m.product_name?.toLowerCase().includes(q) || 
      m.product_sku?.toLowerCase().includes(q) || 
      m.reference_id?.toLowerCase().includes(q)
    );
  }, [search, movements]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/inventory')} className="flex items-center gap-1 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer"><ArrowLeft size={14} /> Kho hàng</button>
          <h1 className="text-xl font-bold text-text-main">Lịch sử xuất nhập kho</h1>
        </div>
        <button onClick={() => exportMovementsToExcel(filtered)} className="flex items-center gap-1.5 px-3 py-2 bg-bg-app border border-border-muted text-text-muted text-xs font-semibold rounded-xl hover:text-text-main cursor-pointer"><FileSpreadsheet size={13} /> Xuất Excel</button>
      </div>

      {/* Date Range */}
      <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />

      <div className="card !py-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 min-w-0 w-full sm:w-auto">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm SP, SKU, mã tham chiếu..."
            className="w-full pl-9 pr-3 py-2 bg-bg-app border border-border-muted rounded-lg text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/50 focus:outline-none" />
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {[{ key: 'all', label: 'Tất cả' }, { key: 'import', label: '↑ Nhập kho' }, { key: 'sale', label: '↓ Bán' }, { key: 'adjust', label: '± Điều chỉnh' }, { key: 'damage', label: '🗑 Hỏng' }, { key: 'return', label: '🔄 Trả' }].map(f => (
            <button key={f.key} onClick={() => setTypeFilter(f.key)} className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${typeFilter === f.key ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>{f.label}</button>
          ))}
        </div>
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
                  <th className="text-left px-5 py-3 font-semibold text-text-muted">Thời gian</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted">Loại</th>
                  <th className="text-left px-3 py-3 font-semibold text-text-muted min-w-[200px]">Sản phẩm</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted">Số lượng</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted hidden md:table-cell">Tồn trước</th>
                  <th className="text-center px-3 py-3 font-semibold text-text-muted hidden md:table-cell">Tồn sau</th>
                  <th className="text-left px-3 py-3 font-semibold text-text-muted hidden lg:table-cell">Mã tham chiếu</th>
                  <th className="text-left px-3 py-3 font-semibold text-text-muted hidden lg:table-cell">Ghi chú</th>
                  <th className="text-right px-5 py-3 font-semibold text-text-muted hidden lg:table-cell">Nhân viên</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && <tr><td colSpan={9} className="text-center py-10 text-text-muted text-sm border-b-0">Không có biến động kho</td></tr>}
                {filtered.map(m => {
                  // Fallback for missing types
                  const cfg = typeConfig[m.type as MovementType] || { label: m.type_label || m.type, color: 'bg-gray-800 text-gray-400 border-gray-600/30', icon: '•', inbound: m.is_inbound };
                  return (
                    <tr key={m.id} className="border-b border-border-muted/30 hover:bg-bg-app/30 transition-colors">
                      <td className="px-5 py-3 text-xs text-text-muted whitespace-nowrap">{relativeTime(m.created_at)}</td>
                      <td className="px-3 py-3 text-center"><span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${cfg.color}`}>{cfg.icon} {cfg.label}</span></td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-md bg-bg-app border border-border-muted overflow-hidden flex items-center justify-center shrink-0">
                            {m.product_image ? <img src={m.product_image} /> : <Package size={10} className="text-text-muted/50" />}
                          </div>
                          <div className="min-w-0"><p className="text-xs font-medium text-text-main truncate">{m.product_name}</p><p className="text-[9px] text-text-muted font-mono">{m.product_sku}</p></div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className={`text-sm font-bold ${cfg.inbound ? 'text-success' : 'text-danger'}`}>
                          {cfg.inbound ? '+' : '-'}{m.quantity}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center text-xs text-text-muted hidden md:table-cell">{m.stock_before}</td>
                      <td className="px-3 py-3 text-center text-xs text-text-muted hidden md:table-cell">{m.stock_after}</td>
                      <td className="px-3 py-3 hidden lg:table-cell">
                        {m.reference_id ? (
                          <span className="text-xs font-mono text-text-muted">{m.reference_id.substring(0, 8)}...</span>
                        ) : <span className="text-text-muted/40 text-xs">—</span>}
                      </td>
                      <td className="px-3 py-3 text-xs text-text-muted hidden lg:table-cell max-w-[150px] truncate" title={m.note}>{m.note || '—'}</td>
                      <td className="px-5 py-3 text-right text-xs text-text-muted hidden lg:table-cell">{m.staff_name || 'Hệ thống'}</td>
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
