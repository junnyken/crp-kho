import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package, AlertTriangle, XCircle, Search, Loader2,
  CheckSquare, Square, FileText, Copy, Truck,
} from 'lucide-react';
import { formatVND } from '../../utils/format';
import { getReorderList } from '../../services/reorder.service.js';

type TabFilter = 'all' | 'out' | 'critical';

function DaysLabel({ days }: { days: number }) {
  if (days === 0) return <span className="text-xs font-bold text-red-400">Đã hết</span>;
  if (days >= 999) return <span className="text-xs text-text-muted">N/A</span>;
  if (days <= 3) return <span className="text-xs font-bold text-red-400">Còn {days} ngày</span>;
  if (days <= 14) return <span className="text-xs font-semibold text-amber-400">Còn {days} ngày</span>;
  return <span className="text-xs text-text-muted">Còn {days} ngày</span>;
}

export default function ReorderAlertPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [tab, setTab] = useState<TabFilter>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [copyMsg, setCopyMsg] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      const res = await getReorderList();
      if (res.success) {
        setItems(res.data || []);
        const qMap: Record<string, number> = {};
        for (const item of (res.data || [])) {
          qMap[item.id] = item.suggestedQty;
        }
        setQuantities(qMap);
      }
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    let list = [...items];
    if (tab === 'out') list = list.filter(i => i.status === 'out');
    else if (tab === 'critical') list = list.filter(i => i.status === 'critical' || i.status === 'out');
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(i => i.name.toLowerCase().includes(q) || i.sku?.toLowerCase().includes(q));
    }
    return list;
  }, [items, tab, search]);

  const outCount = items.filter(i => i.status === 'out').length;
  const criticalCount = items.filter(i => i.status === 'critical' || i.status === 'out').length;

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(i => i.id)));
  };

  const updateQty = (id: string, qty: number) => {
    setQuantities(prev => ({ ...prev, [id]: Math.max(1, qty) }));
  };

  // Generate PO text grouped by supplier
  const generatePO = () => {
    const selectedItems = items.filter(i => selected.has(i.id));
    if (!selectedItems.length) return;

    const grouped: Record<string, any[]> = {};
    for (const item of selectedItems) {
      const key = item.supplier || 'Chưa có NCC';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(item);
    }

    let text = `═══ PHIẾU ĐẶT HÀNG ═══\nNgày: ${new Date().toLocaleDateString('vi-VN')}\n\n`;
    let grandTotal = 0;

    for (const [supplier, products] of Object.entries(grouped)) {
      text += `━━━ NCC: ${supplier} ━━━\n`;
      const supplierItem = products[0];
      if (supplierItem.supplierPhone) text += `SĐT: ${supplierItem.supplierPhone}\n`;
      text += '\n';

      products.forEach((p, i) => {
        const qty = quantities[p.id] || p.suggestedQty;
        const total = qty * p.cost_price;
        grandTotal += total;
        text += `${i + 1}. ${p.name} (${p.sku})\n`;
        text += `   SL: ${qty} ${p.unit} × ${formatVND(p.cost_price)} = ${formatVND(total)}\n\n`;
      });
    }
    text += `═══════════════════════\nTỔNG TIỀN: ${formatVND(grandTotal)}\n`;

    navigator.clipboard.writeText(text);
    setCopyMsg('✅ Đã copy phiếu đặt hàng!');
    setTimeout(() => setCopyMsg(''), 3000);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-main">📦 Cần nhập thêm hàng</h1>
          <p className="text-xs text-text-muted mt-0.5">{items.length} sản phẩm cần bổ sung</p>
        </div>
        {selected.size > 0 && (
          <button onClick={generatePO}
            className="btn-primary flex items-center gap-1.5 !text-xs">
            <FileText size={13} /> {copyMsg || `📋 Tạo phiếu đặt hàng (${selected.size} SP)`}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 size={28} className="animate-spin text-primary" /><span className="ml-3 text-sm text-text-muted">Đang tải...</span></div>
      ) : (
        <>
          {/* Filter tabs */}
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <button onClick={() => setTab('out')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${tab === 'out' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-bg-card border border-border-muted text-text-muted'}`}>
                🔴 Hết hàng ({outCount})
              </button>
              <button onClick={() => setTab('critical')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${tab === 'critical' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-bg-card border border-border-muted text-text-muted'}`}>
                🟡 Sắp hết ({criticalCount})
              </button>
              <button onClick={() => setTab('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${tab === 'all' ? 'bg-primary text-black' : 'bg-bg-card border border-border-muted text-text-muted'}`}>
                📊 Tất cả ({items.length})
              </button>
            </div>
            <div className="relative flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm SP, SKU..."
                className="w-full pl-9 pr-3 py-2 bg-bg-card border border-border-muted rounded-xl text-xs text-text-main focus:outline-none focus:border-primary/50" />
            </div>
          </div>

          {/* Reorder Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-border-muted/50">
                  <th className="px-3 py-2.5 w-8">
                    <button onClick={toggleAll} className="cursor-pointer text-text-muted hover:text-primary">
                      {selected.size === filtered.length && filtered.length > 0 ? <CheckSquare size={14} className="text-primary" /> : <Square size={14} />}
                    </button>
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold text-text-muted">Sản phẩm</th>
                  <th className="text-left px-3 py-2.5 font-semibold text-text-muted hidden md:table-cell">Danh mục</th>
                  <th className="text-left px-3 py-2.5 font-semibold text-text-muted hidden lg:table-cell">NCC</th>
                  <th className="text-center px-3 py-2.5 font-semibold text-text-muted">Tồn</th>
                  <th className="text-center px-3 py-2.5 font-semibold text-text-muted">Min</th>
                  <th className="text-center px-3 py-2.5 font-semibold text-text-muted">Thiếu</th>
                  <th className="text-center px-3 py-2.5 font-semibold text-text-muted hidden md:table-cell">TB/ngày</th>
                  <th className="text-center px-3 py-2.5 font-semibold text-text-muted">Dự kiến hết</th>
                  <th className="text-center px-3 py-2.5 font-semibold text-text-muted">Gợi ý nhập</th>
                </tr></thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={10} className="text-center py-10"><p className="text-2xl mb-1">✅</p><p className="text-sm text-text-muted">Tất cả sản phẩm đủ hàng!</p></td></tr>
                  ) : filtered.map(item => {
                    const isOut = item.status === 'out';
                    const isCritical = item.status === 'critical';
                    const rowBg = isOut ? 'bg-red-500/[0.04] border-l-2 border-l-red-500' : isCritical ? 'bg-amber-500/[0.03] border-l-2 border-l-amber-500' : '';
                    return (
                      <tr key={item.id} className={`border-b border-border-muted/20 hover:bg-bg-app/50 transition-colors ${rowBg}`}>
                        <td className="px-3 py-2.5">
                          <button onClick={() => toggleSelect(item.id)} className="cursor-pointer text-text-muted hover:text-primary">
                            {selected.has(item.id) ? <CheckSquare size={14} className="text-primary" /> : <Square size={14} />}
                          </button>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-text-main">{item.name}</p>
                          <p className="text-[10px] text-text-muted font-mono">{item.sku}</p>
                        </td>
                        <td className="px-3 py-2.5 text-text-muted hidden md:table-cell">{item.category}</td>
                        <td className="px-3 py-2.5 hidden lg:table-cell">
                          <p className="text-text-muted">{item.supplier}</p>
                          {item.supplierPhone && <p className="text-[9px] text-text-muted/50">{item.supplierPhone}</p>}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span className={`font-bold ${isOut ? 'text-red-400' : isCritical ? 'text-amber-400' : 'text-text-main'}`}>{item.current_stock}</span>
                          <span className="text-text-muted/40 text-[9px] ml-0.5">{item.unit}</span>
                        </td>
                        <td className="px-3 py-2.5 text-center text-text-muted">{item.min_stock}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-red-400">{item.deficit > 0 ? `-${item.deficit}` : '—'}</td>
                        <td className="px-3 py-2.5 text-center text-text-muted hidden md:table-cell">{item.avgDaily}</td>
                        <td className="px-3 py-2.5 text-center"><DaysLabel days={item.daysUntilEmpty} /></td>
                        <td className="px-3 py-2.5 text-center">
                          <input type="number" value={quantities[item.id] || item.suggestedQty} onChange={e => updateQty(item.id, Number(e.target.value))} min={1}
                            className="w-16 px-2 py-1 bg-bg-app border border-border-muted rounded-lg text-xs text-center text-primary font-bold focus:outline-none focus:border-primary/50" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer info */}
          {filtered.length > 0 && (
            <div className="flex items-center gap-3 text-[10px] text-text-muted/50">
              <span>💡 Gợi ý nhập = TB bán/ngày × 30 ngày − tồn hiện tại</span>
              <span>•</span>
              <span>Chọn SP → "Tạo phiếu đặt hàng" → Tự động group theo NCC</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
