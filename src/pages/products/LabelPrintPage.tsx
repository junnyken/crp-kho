import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Search, CheckSquare, Square, Printer, Download,
  Loader2, Package, Tag,
} from 'lucide-react';
import bwipjs from 'bwip-js';
import QRCode from 'qrcode';
import { formatVND } from '../../utils/format';
import { getProducts, getCategories } from '../../services/product.service.js';

type Template = 'mini' | 'standard' | 'qr';

const TEMPLATES: { key: Template; label: string; size: string }[] = [
  { key: 'mini', label: 'Mini — Barcode', size: '40×25mm' },
  { key: 'standard', label: 'Standard — Barcode', size: '60×40mm' },
  { key: 'qr', label: 'QR Code', size: '50×50mm' },
];

const PAPER_SIZES = ['A4', 'A5', 'Cuộn 58mm', 'Cuộn 80mm'];
const COLS_OPTIONS = ['auto', '2', '3', '4'];

// ─── Barcode/QR generation helpers ─────────────────────────

async function generateBarcode(text: string): Promise<string> {
  try {
    const canvas = document.createElement('canvas');
    bwipjs.toCanvas(canvas, {
      bcid: 'code128',
      text: text || 'N/A',
      scale: 3,
      height: 10,
      includetext: false,
    });
    return canvas.toDataURL('image/png');
  } catch { return ''; }
}

async function generateQR(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text || 'N/A', { width: 120, margin: 1, color: { dark: '#000', light: '#fff' } });
  } catch { return ''; }
}

// ═══════════════════════════════════════════════════════════

export default function LabelPrintPage() {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [template, setTemplate] = useState<Template>('standard');
  const [qtyPerProduct, setQtyPerProduct] = useState(1);
  const [paper, setPaper] = useState('A4');
  const [cols, setCols] = useState('auto');
  const [showPrice, setShowPrice] = useState(true);

  const [barcodeMap, setBarcodeMap] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [pRes, cRes] = await Promise.all([
        getProducts({ limit: 500 }),
        getCategories(),
      ]);
      if (pRes.success) setProducts(pRes.data || []);
      if (cRes.success) setCategories(cRes.data || []);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    let list = products;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p => p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q));
    }
    if (catFilter !== 'all') {
      list = list.filter(p => p.category_id === catFilter);
    }
    return list;
  }, [products, search, catFilter]);

  const toggleSelect = (id: string) => {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const selectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(p => p.id)));
  };

  const selectedProducts = useMemo(() => products.filter(p => selected.has(p.id)), [products, selected]);

  // Generate barcodes/QRs for selected products
  const generateAll = useCallback(async () => {
    setGenerating(true);
    const map: Record<string, string> = {};
    for (const p of selectedProducts) {
      const code = p.sku || p.id.substring(0, 12);
      map[p.id] = template === 'qr' ? await generateQR(code) : await generateBarcode(code);
    }
    setBarcodeMap(map);
    setGenerating(false);
  }, [selectedProducts, template]);

  useEffect(() => { if (selectedProducts.length > 0) generateAll(); }, [generateAll]);

  const autoCols = paper === 'Cuộn 58mm' ? 1 : paper === 'Cuộn 80mm' ? (template === 'mini' ? 2 : 1) : (template === 'mini' ? 4 : template === 'standard' ? 3 : 3);
  const actualCols = cols === 'auto' ? autoCols : Number(cols);

  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>In tem nhãn</title><style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: 'Segoe UI', sans-serif; }
      .grid { display: grid; grid-template-columns: repeat(${actualCols}, 1fr); gap: 2px; }
      .label { border: 1px solid #ccc; padding: 6px; text-align: center; page-break-inside: avoid; }
      .label img { max-width: 100%; }
      .name { font-size: 9px; font-weight: 600; margin-top: 2px; }
      .sku { font-size: 8px; color: #666; }
      .price { font-size: 10px; font-weight: 700; margin-top: 2px; }
      .brand { font-size: 7px; color: #999; }
      @media print { body { margin: 0; } }
    </style></head><body>${content.innerHTML}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); w.close(); }, 500);
  };

  return (
    <div className="animate-fade-in space-y-5">
      <button onClick={() => navigate('/products')} className="flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors cursor-pointer">
        <ArrowLeft size={14} /> Sản phẩm
      </button>
      <h1 className="text-xl font-bold text-text-main">🏷️ In tem nhãn & Barcode</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ═══ LEFT — Product selector ═══ */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card space-y-3">
            <h3 className="text-sm font-bold text-text-main">Step 1: Chọn sản phẩm</h3>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm SP, SKU..."
                className="w-full pl-9 pr-3 py-2 bg-bg-app border border-border-muted rounded-xl text-xs text-text-main focus:outline-none focus:border-primary/50" />
            </div>
            <div className="flex flex-wrap gap-1">
              <button onClick={() => setCatFilter('all')} className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer ${catFilter === 'all' ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>Tất cả</button>
              {categories.map((c: any) => (
                <button key={c.id} onClick={() => setCatFilter(c.id)} className={`px-2 py-1 text-[10px] font-semibold rounded-md cursor-pointer ${catFilter === c.id ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>{c.name}</button>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <button onClick={selectAll} className="flex items-center gap-1 text-[10px] text-text-muted hover:text-primary cursor-pointer">
                {selected.size === filtered.length && filtered.length > 0 ? <CheckSquare size={12} className="text-primary" /> : <Square size={12} />}
                {selected.size === filtered.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
              </button>
              <span className="text-[10px] text-text-muted">Đã chọn: {selected.size}</span>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1">
              {loading ? (
                <div className="flex items-center justify-center py-6"><Loader2 size={16} className="animate-spin text-primary" /></div>
              ) : filtered.map(p => (
                <button key={p.id} onClick={() => toggleSelect(p.id)}
                  className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${selected.has(p.id) ? 'bg-primary/10 border border-primary/30' : 'bg-bg-app border border-transparent hover:border-border-muted'}`}>
                  {selected.has(p.id) ? <CheckSquare size={13} className="text-primary shrink-0" /> : <Square size={13} className="text-text-muted shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-text-main truncate">{p.name}</p>
                    <p className="text-[9px] text-text-muted font-mono">{p.sku} · {formatVND(p.sale_price)}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* ═══ Step 2 + 3: Config ═══ */}
          <div className="card space-y-3">
            <h3 className="text-sm font-bold text-text-main">Step 2: Chọn template</h3>
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATES.map(t => (
                <button key={t.key} onClick={() => setTemplate(t.key)}
                  className={`p-2 rounded-xl text-center cursor-pointer transition-all border ${template === t.key ? 'bg-primary/10 border-primary/40 text-primary' : 'bg-bg-app border-border-muted text-text-muted'}`}>
                  <p className="text-xs font-semibold">{t.key === 'mini' ? '📏' : t.key === 'standard' ? '🏷️' : '📱'}</p>
                  <p className="text-[9px] font-semibold mt-0.5">{t.label.split('—')[0]}</p>
                  <p className="text-[8px] text-text-muted">{t.size}</p>
                </button>
              ))}
            </div>

            <h3 className="text-sm font-bold text-text-main mt-4">Step 3: Cấu hình in</h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Số tem/SP:</span>
                <input type="number" min={1} max={50} value={qtyPerProduct} onChange={e => setQtyPerProduct(Math.max(1, Number(e.target.value)))}
                  className="w-16 px-2 py-1 bg-bg-app border border-border-muted rounded-lg text-center text-text-main focus:outline-none focus:border-primary/50" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Khổ giấy:</span>
                <div className="flex gap-1">
                  {PAPER_SIZES.map(s => (
                    <button key={s} onClick={() => setPaper(s)} className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${paper === s ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>{s}</button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Số cột:</span>
                <div className="flex gap-1">
                  {COLS_OPTIONS.map(c => (
                    <button key={c} onClick={() => setCols(c)} className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${cols === c ? 'bg-primary text-black' : 'bg-bg-app text-text-muted border border-border-muted'}`}>{c}</button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Hiển thị giá:</span>
                <button onClick={() => setShowPrice(!showPrice)} className={`w-10 h-5 rounded-full transition-colors cursor-pointer ${showPrice ? 'bg-primary' : 'bg-border-muted'}`}>
                  <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${showPrice ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Print buttons */}
          {selected.size > 0 && (
            <div className="flex gap-2">
              <button onClick={handlePrint} disabled={generating}
                className="flex-1 btn-primary flex items-center justify-center gap-1.5 !text-xs disabled:opacity-50">
                <Printer size={13} /> 🖨️ In ngay ({selected.size * qtyPerProduct} tem)
              </button>
            </div>
          )}
        </div>

        {/* ═══ RIGHT — Preview ═══ */}
        <div className="lg:col-span-2">
          <div className="card">
            <h3 className="text-sm font-bold text-text-main mb-3">Preview ({selected.size} SP × {qtyPerProduct} = {selected.size * qtyPerProduct} tem)</h3>
            {selected.size === 0 ? (
              <div className="text-center py-16">
                <Tag size={32} className="text-text-muted/20 mx-auto mb-3" />
                <p className="text-sm text-text-muted">Chọn sản phẩm bên trái để xem preview</p>
              </div>
            ) : generating ? (
              <div className="flex items-center justify-center py-16"><Loader2 size={24} className="animate-spin text-primary" /><span className="ml-2 text-sm text-text-muted">Đang tạo barcode...</span></div>
            ) : (
              <div ref={printRef}>
                <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${actualCols}, 1fr)` }}>
                  {selectedProducts.flatMap(p =>
                    Array.from({ length: qtyPerProduct }, (_, i) => (
                      <div key={`${p.id}-${i}`} className={`border border-border-muted rounded-lg p-2 text-center bg-white ${template === 'qr' ? 'flex items-center gap-2 text-left' : ''}`}>
                        {template === 'qr' ? (
                          <>
                            {barcodeMap[p.id] && <img src={barcodeMap[p.id]} alt="QR" className="w-16 h-16 shrink-0" />}
                            <div className="min-w-0">
                              <p className="text-[8px] text-gray-800 font-semibold truncate">{p.name}</p>
                              <p className="text-[7px] text-gray-500 font-mono">{p.sku}</p>
                              {showPrice && <p className="text-[9px] font-bold text-black mt-0.5">{formatVND(p.sale_price)}</p>}
                            </div>
                          </>
                        ) : (
                          <>
                            {template === 'standard' && <p className="text-[7px] text-gray-400 font-semibold">StockMate Pro</p>}
                            {barcodeMap[p.id] && <img src={barcodeMap[p.id]} alt="barcode" className="mx-auto my-1" style={{ height: template === 'mini' ? 24 : 32, maxWidth: '100%' }} />}
                            <p className="text-[7px] text-gray-500 font-mono">{p.sku}</p>
                            <p className={`font-semibold text-gray-800 truncate ${template === 'mini' ? 'text-[8px]' : 'text-[9px]'}`}>{p.name}</p>
                            {showPrice && <p className="text-[9px] font-bold text-black mt-0.5">{template === 'standard' ? 'Giá bán lẻ: ' : ''}{formatVND(p.sale_price)}</p>}
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
