import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileSpreadsheet, Upload, Download, ArrowLeft, ArrowRight, Rocket,
  CheckCircle2, XCircle, AlertTriangle, RefreshCw, Loader2, Package, Users,
  ClipboardList, Eye, MapPin, Pencil, Trash2, RotateCcw,
} from 'lucide-react';
import {
  parseFile, detectFormat, autoMapColumns, transformRow,
  validateProductRow, validateCustomerRow,
  getProductFields, getCustomerFields,
  importProducts, importCustomers,
  generateProductTemplate, generateCustomerTemplate,
} from '../../services/import.service.js';

type ImportTab = 'products' | 'customers';
type Step = 'upload' | 'mapping' | 'preview' | 'progress' | 'complete';

interface LogEntry {
  idx: number; name: string; status: string; message: string;
}

export default function ImportPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<ImportTab>((searchParams.get('tab') as ImportTab) || 'products');
  const [step, setStep] = useState<Step>('upload');

  // File state
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [format, setFormat] = useState('custom');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');

  // Mapping state
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Preview state
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, newCount: 0, updateCount: 0, errorCount: 0 });

  // Options
  const [skipErrors, setSkipErrors] = useState(true);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [importImages, setImportImages] = useState(false);
  const [createCategories, setCreateCategories] = useState(true);

  // Progress state
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [importing, setImporting] = useState(false);

  // Results
  const [results, setResults] = useState<any>(null);

  // Inline edit state
  const [editingCell, setEditingCell] = useState<{ rowIdx: number; field: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logEndRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [dragOver, setDragOver] = useState(false);

  // Auto-scroll log
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Reset when switching tabs
  function resetAll() {
    setStep('upload');
    setFile(null);
    setHeaders([]);
    setRows([]);
    setFormat('custom');
    setMapping({});
    setPreviewData([]);
    setStats({ total: 0, newCount: 0, updateCount: 0, errorCount: 0 });
    setProgress({ current: 0, total: 0 });
    setLogs([]);
    setResults(null);
    setParseError('');
  }

  function handleTabChange(newTab: ImportTab) {
    setTab(newTab);
    resetAll();
  }

  // ─── Step 1: Upload ──────────────────────────────────

  async function handleFile(f: File) {
    if (!f) return;
    const maxSize = 10 * 1024 * 1024;
    if (f.size > maxSize) {
      setParseError('File quá lớn (tối đa 10MB)');
      return;
    }
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext || '')) {
      setParseError('Chỉ hỗ trợ file .xlsx, .xls, .csv');
      return;
    }

    setParsing(true);
    setParseError('');
    try {
      const { headers: h, rows: r } = await parseFile(f);
      if (r.length === 0) {
        setParseError('File không có dữ liệu');
        setParsing(false);
        return;
      }
      setFile(f);
      setHeaders(h);
      setRows(r);
      const fmt = detectFormat(h);
      setFormat(fmt);
      const autoMap = autoMapColumns(h, fmt, tab) as Record<string, string>;
      setMapping(autoMap);
      setStep('mapping');
    } catch (err: any) {
      setParseError(err.message || 'Lỗi đọc file');
    } finally {
      setParsing(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  // ─── Step 2: Mapping → Step 3: Preview ────────────────

  function goToPreview() {
    const mapped = rows.map(r => transformRow(r, mapping));
    // Build simple preview with status
    const skuSet = new Set<string>();
    let newC = 0, updateC = 0, errC = 0;

    const preview = mapped.map((m, i) => {
      if (tab === 'products') {
        const v = validateProductRow(m, skuSet);
        if (v.status === 'new') newC++;
        else if (v.status === 'update') updateC++;
        if (!v.valid) errC++;
        skuSet.add(v.sku);
        return { ...m, _idx: i + 1, _status: v.status, _errors: v.errors };
      } else {
        const phoneSet = new Set(preview?.filter((p: any) => p?.phone).map((p: any) => p.phone) || []);
        const v = validateCustomerRow(m, phoneSet);
        if (v.status === 'new') newC++;
        else if (v.status === 'update') updateC++;
        if (!v.valid) errC++;
        return { ...m, _idx: i + 1, _status: v.status, _errors: v.errors };
      }
    });

    setPreviewData(preview);
    setStats({ total: mapped.length, newCount: newC, updateCount: updateC, errorCount: errC });
    setStep('preview');
  }

  // ─── Inline Edit Helpers ──────────────────────────────

  function startEdit(rowIdx: number, field: string, currentValue: string) {
    setEditingCell({ rowIdx, field });
    setEditValue(currentValue || '');
  }

  function saveEdit() {
    if (!editingCell) return;
    const { rowIdx, field } = editingCell;
    // Update the previewData
    setPreviewData(prev => {
      const updated = [...prev];
      updated[rowIdx] = { ...updated[rowIdx], [field]: editValue };
      return updated;
    });
    // Also update the source rows so import uses the corrected data
    // Find the reverse mapping: appField → fileColumn
    const reverseMapping: Record<string, string> = {};
    for (const [fileCol, appField] of Object.entries(mapping)) {
      reverseMapping[appField] = fileCol;
    }
    const fileCol = reverseMapping[field];
    if (fileCol) {
      setRows(prev => {
        const updated = [...prev];
        updated[rowIdx] = { ...updated[rowIdx], [fileCol]: editValue };
        return updated;
      });
    }
    setEditingCell(null);
    setEditValue('');
  }

  function cancelEdit() {
    setEditingCell(null);
    setEditValue('');
  }

  function deleteRow(rowIdx: number) {
    setPreviewData(prev => prev.filter((_, i) => i !== rowIdx).map((r, i) => ({ ...r, _idx: i + 1 })));
    setRows(prev => prev.filter((_, i) => i !== rowIdx));
  }

  function revalidateAll() {
    // Re-run validation on current previewData
    const skuSet = new Set<string>();
    let newC = 0, updateC = 0, errC = 0;
    const revalidated = previewData.map((m, i) => {
      if (tab === 'products') {
        const v = validateProductRow(m, skuSet);
        if (v.status === 'new') newC++;
        else if (v.status === 'update') updateC++;
        if (!v.valid) errC++;
        skuSet.add(v.sku);
        return { ...m, _idx: i + 1, _status: v.status, _errors: v.errors };
      } else {
        const phoneSet = new Set(revalidated?.filter((p: any) => p?.phone).map((p: any) => p.phone) || []);
        const v = validateCustomerRow(m, phoneSet);
        if (v.status === 'new') newC++;
        else if (v.status === 'update') updateC++;
        if (!v.valid) errC++;
        return { ...m, _idx: i + 1, _status: v.status, _errors: v.errors };
      }
    });
    setPreviewData(revalidated);
    setStats({ total: revalidated.length, newCount: newC, updateCount: updateC, errorCount: errC });
  }

  // ─── Step 4: Import ──────────────────────────────────

  async function startImport() {
    setStep('progress');
    setImporting(true);
    setLogs([]);
    setProgress({ current: 0, total: rows.length });

    const options = { skipErrors, updateExisting, importImages, createCategories };

    const onProgress = (p: any) => {
      setProgress({ current: p.current, total: p.total });
      if (p.logs?.length) {
        setLogs(prev => {
          const lastIdx = prev.length > 0 ? prev[prev.length - 1].idx : 0;
          const newLogs = p.logs.filter((l: LogEntry) => l.idx > lastIdx);
          return [...prev, ...newLogs];
        });
      }
    };

    try {
      let res;
      if (tab === 'products') {
        res = await importProducts(rows, mapping, options, onProgress);
      } else {
        res = await importCustomers(rows, mapping, options, onProgress);
      }
      setResults(res);
      setLogs(res.logs || []);
      setStep('complete');
    } catch (err: any) {
      setResults({ inserted: 0, updated: 0, skipped: 0, errors: [{ message: err.message }], logs: [] });
      setStep('complete');
    } finally {
      setImporting(false);
    }
  }

  // ─── Field options ──────────────────────────────────
  const fieldOptions = tab === 'products' ? getProductFields() : getCustomerFields();

  // ─── Mapped fields count ────────────────────────────
  const mappedCount = Object.values(mapping).filter(Boolean).length;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Banner */}
      <div className="card !py-5 !px-6 bg-gradient-to-r from-primary/5 to-success/5 border-primary/20">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/15 flex items-center justify-center">
            <Download size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text-main">Import dữ liệu hàng loạt</h1>
            <p className="text-xs text-text-muted mt-0.5">Hỗ trợ file Excel (.xlsx) và CSV (.csv) — Tương thích WooCommerce export</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-bg-card border border-border-muted rounded-xl p-1">
        <button
          onClick={() => handleTabChange('products')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === 'products' ? 'bg-primary text-black' : 'text-text-muted hover:text-text-main'
          }`}
        >
          <Package size={16} /> Nhập sản phẩm
        </button>
        <button
          onClick={() => handleTabChange('customers')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === 'customers' ? 'bg-primary text-black' : 'text-text-muted hover:text-text-main'
          }`}
        >
          <Users size={16} /> Nhập khách hàng
        </button>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        {[
          { key: 'upload', label: 'Tải file', icon: Upload },
          { key: 'mapping', label: 'Ghép cột', icon: MapPin },
          { key: 'preview', label: 'Xem trước', icon: Eye },
          { key: 'progress', label: 'Import', icon: Rocket },
          { key: 'complete', label: 'Hoàn tất', icon: CheckCircle2 },
        ].map((s, i) => {
          const steps: Step[] = ['upload', 'mapping', 'preview', 'progress', 'complete'];
          const currentIdx = steps.indexOf(step);
          const thisIdx = i;
          const isActive = step === s.key;
          const isDone = thisIdx < currentIdx;
          return (
            <div key={s.key} className="flex items-center gap-2 flex-1">
              <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                isActive ? 'bg-primary/15 text-primary border border-primary/30' :
                isDone ? 'bg-success/10 text-success' : 'text-text-muted/50'
              }`}>
                {isDone ? <CheckCircle2 size={12} /> : <s.icon size={12} />}
                <span className="hidden sm:inline">{s.label}</span>
              </div>
              {i < 4 && <div className={`flex-1 h-px ${isDone ? 'bg-success/40' : 'bg-border-muted'}`} />}
            </div>
          );
        })}
      </div>

      {/* ═══════ STEP 1: Upload ═══════ */}
      {step === 'upload' && (
        <div className="space-y-4 animate-fade-in">
          {/* DropZone */}
          <div
            ref={dropRef}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center h-40 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
              dragOver ? 'border-primary bg-primary/5' : 'border-border-muted hover:border-primary/40 hover:bg-bg-card'
            }`}
          >
            {parsing ? (
              <Loader2 size={36} className="animate-spin text-primary mb-2" />
            ) : (
              <FileSpreadsheet size={48} className="text-primary/60 mb-3" />
            )}
            <p className="text-sm font-semibold text-text-main">
              {parsing ? 'Đang đọc file...' : 'Kéo thả file Excel/CSV vào đây'}
            </p>
            <p className="text-xs text-text-muted mt-1">
              Hỗ trợ WooCommerce export & file tùy chỉnh
            </p>
            {!parsing && (
              <button className="mt-3 px-4 py-1.5 bg-primary/15 text-primary text-xs font-semibold rounded-lg hover:bg-primary/25 transition-colors">
                Chọn file
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </div>

          {parseError && (
            <div className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
              <XCircle size={16} /> {parseError}
            </div>
          )}

          {/* Template download */}
          <button
            onClick={() => tab === 'products' ? generateProductTemplate() : generateCustomerTemplate()}
            className="flex items-center gap-2 px-4 py-2.5 bg-bg-card border border-border-muted rounded-xl text-xs font-semibold text-text-muted hover:text-primary hover:border-primary/30 transition-all cursor-pointer"
          >
            <Download size={14} /> Tải file mẫu ({tab === 'products' ? 'Sản phẩm' : 'Khách hàng'})
          </button>
        </div>
      )}

      {/* ═══════ STEP 2: Column Mapping ═══════ */}
      {step === 'mapping' && (
        <div className="space-y-4 animate-fade-in">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
                  <MapPin size={14} className="text-primary" /> Ghép cột dữ liệu
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  {format === 'woocommerce' ? (
                    <span className="text-success">✅ Phát hiện định dạng WooCommerce — đã tự động ghép cột</span>
                  ) : (
                    <span>Chọn cột tương ứng cho từng trường dữ liệu</span>
                  )}
                </p>
              </div>
              <span className="text-xs text-text-muted bg-bg-app px-2.5 py-1 rounded-lg">
                {file?.name} · {rows.length} dòng
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {headers.map(h => (
                <div key={h} className="flex items-center gap-3 p-3 bg-bg-app rounded-xl">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono text-text-muted truncate" title={h}>{h}</p>
                    <p className="text-[10px] text-text-muted/60 truncate mt-0.5">
                      VD: {String(rows[0]?.[h] ?? '').slice(0, 40)}
                    </p>
                  </div>
                  <ArrowRight size={12} className="text-text-muted/30 shrink-0" />
                  <select
                    value={mapping[h] || ''}
                    onChange={e => setMapping({ ...mapping, [h]: e.target.value })}
                    className="bg-bg-card border border-border-muted rounded-lg px-2.5 py-1.5 text-xs text-text-main focus:border-primary/50 focus:outline-none cursor-pointer min-w-[140px]"
                  >
                    {fieldOptions.map(f => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button onClick={resetAll} className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text-main transition-colors cursor-pointer">
              <ArrowLeft size={12} /> Chọn file khác
            </button>
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-muted">{mappedCount} cột đã ghép</span>
              <button
                onClick={goToPreview}
                disabled={mappedCount === 0}
                className="flex items-center gap-2 px-5 py-2.5 bg-primary text-black font-semibold text-sm rounded-xl hover:bg-primary-dark transition-colors cursor-pointer disabled:opacity-40"
              >
                Xem trước <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ STEP 3: Preview ═══════ */}
      {step === 'preview' && (
        <div className="space-y-4 animate-fade-in">
          {/* Summary */}
          <div className="card !py-3 !px-5 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-muted">Tổng: <span className="font-bold text-text-main">{stats.total} dòng</span></span>
              {stats.errorCount > 0 && (
                <button onClick={revalidateAll} className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-[10px] font-semibold rounded-lg hover:bg-primary/20 transition-colors cursor-pointer">
                  <RotateCcw size={10} /> Kiểm tra lại
                </button>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1 text-success"><CheckCircle2 size={12} /> Mới: <b>{stats.newCount}</b></span>
              <span className="flex items-center gap-1 text-info"><RefreshCw size={12} /> Cập nhật: <b>{stats.updateCount}</b></span>
              <span className="flex items-center gap-1 text-danger"><XCircle size={12} /> Lỗi: <b>{stats.errorCount}</b></span>
            </div>
          </div>

          {stats.errorCount > 0 && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400">
              <Pencil size={13} /> Bấm vào ô có lỗi (chữ đỏ) để sửa trực tiếp, hoặc bấm 🗑 để xoá dòng. Sau khi sửa xong, bấm "Kiểm tra lại".
            </div>
          )}

          {/* Preview Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border-muted/50">
                    <th className="text-left px-4 py-2.5 font-semibold text-text-muted w-10">#</th>
                    {tab === 'products' ? (
                      <>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">SKU</th>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Tên</th>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Danh mục</th>
                        <th className="text-center px-4 py-2.5 font-semibold text-text-muted">Tồn kho</th>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Hình ảnh</th>
                      </>
                    ) : (
                      <>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Tên</th>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">SĐT</th>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Email</th>
                        <th className="text-left px-4 py-2.5 font-semibold text-text-muted">Nguồn</th>
                      </>
                    )}
                    <th className="text-center px-4 py-2.5 font-semibold text-text-muted">Trạng thái</th>
                    <th className="text-center px-4 py-2.5 font-semibold text-text-muted w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.slice(0, 20).map((row: any, i: number) => {
                    const isError = row._status === 'error';
                    const editableFields = tab === 'products'
                      ? ['sku', 'name', 'category_name', 'current_stock']
                      : ['full_name', 'phone', 'email', 'source'];

                    function renderCell(field: string, displayValue: string, isRequired = false) {
                      const isEmpty = !displayValue;
                      const isEditing = editingCell?.rowIdx === i && editingCell?.field === field;

                      if (isEditing) {
                        return (
                          <td className="px-2 py-1">
                            <div className="flex items-center gap-1">
                              <input
                                autoFocus
                                value={editValue}
                                onChange={e => setEditValue(e.target.value)}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') saveEdit();
                                  if (e.key === 'Escape') cancelEdit();
                                }}
                                className="w-full bg-bg-app border border-primary rounded px-2 py-1 text-xs text-text-main focus:outline-none"
                              />
                              <button onClick={saveEdit} className="p-1 text-success hover:bg-success/10 rounded cursor-pointer"><CheckCircle2 size={12} /></button>
                              <button onClick={cancelEdit} className="p-1 text-text-muted hover:bg-bg-app rounded cursor-pointer"><XCircle size={12} /></button>
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td
                          className={`px-4 py-2.5 ${isEmpty && isRequired ? 'text-red-400' : 'text-text-main'} ${isError ? 'cursor-pointer hover:bg-primary/5 group/cell' : ''} max-w-[200px] truncate`}
                          onClick={() => isError ? startEdit(i, field, displayValue) : null}
                          title={isError ? 'Bấm để sửa' : displayValue}
                        >
                          <span className="flex items-center gap-1">
                            {isEmpty && isRequired ? '—' : displayValue || '—'}
                            {isError && <Pencil size={10} className="text-text-muted/30 opacity-0 group-hover/cell:opacity-100 transition-opacity shrink-0" />}
                          </span>
                        </td>
                      );
                    }

                    return (
                      <tr key={i} className={`border-b border-border-muted/20 ${isError ? 'bg-red-500/5' : 'hover:bg-bg-app/40'} transition-colors`}>
                        <td className="px-4 py-2.5 text-text-muted">{row._idx}</td>
                        {tab === 'products' ? (
                          <>
                            {renderCell('sku', row.sku, true)}
                            {renderCell('name', row.name, true)}
                            {renderCell('category_name', row.category_name)}
                            <td className="px-4 py-2.5 text-center text-text-muted">{row.current_stock || 0}</td>
                            <td className="px-4 py-2.5 text-text-muted text-[10px] max-w-[120px] truncate">{row.images || '—'}</td>
                          </>
                        ) : (
                          <>
                            {renderCell('full_name', row.full_name, true)}
                            {renderCell('phone', row.phone)}
                            {renderCell('email', row.email)}
                            {renderCell('source', row.source)}
                          </>
                        )}
                        <td className="px-4 py-2.5 text-center">
                          {row._status === 'new' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-500/15 text-green-400 rounded-full text-[10px] font-bold">🟢 Mới</span>
                          )}
                          {row._status === 'update' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-500/15 text-blue-400 rounded-full text-[10px] font-bold">🔄 Trùng</span>
                          )}
                          {row._status === 'error' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-500/15 text-red-400 rounded-full text-[10px] font-bold" title={row._errors?.join(', ')}>⚠️ {row._errors?.[0] || 'Lỗi'}</span>
                          )}
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <button
                            onClick={() => deleteRow(i)}
                            className="p-1 rounded text-text-muted/30 hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                            title="Xoá dòng"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {previewData.length > 20 && (
              <div className="px-4 py-2 text-[10px] text-text-muted bg-bg-app border-t border-border-muted/30">
                ... và {previewData.length - 20} dòng nữa
              </div>
            )}
          </div>

          {/* Options */}
          <div className="card !py-3 !px-5 space-y-2">
            <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
              <input type="checkbox" checked={skipErrors} onChange={e => setSkipErrors(e.target.checked)} className="rounded accent-primary" />
              Bỏ qua dòng lỗi, nhập dòng hợp lệ
            </label>
            <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
              <input type="checkbox" checked={updateExisting} onChange={e => setUpdateExisting(e.target.checked)} className="rounded accent-primary" />
              Cập nhật đè {tab === 'products' ? 'sản phẩm trùng SKU' : 'khách hàng trùng SĐT'}
            </label>
            {tab === 'products' && (
              <>
                <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
                  <input type="checkbox" checked={importImages} onChange={e => setImportImages(e.target.checked)} className="rounded accent-primary" />
                  Nhập ảnh từ URL gốc
                </label>
                <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
                  <input type="checkbox" checked={createCategories} onChange={e => setCreateCategories(e.target.checked)} className="rounded accent-primary" />
                  Tự tạo danh mục nếu chưa tồn tại
                </label>
              </>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <button onClick={() => setStep('mapping')} className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text-main transition-colors cursor-pointer">
              <ArrowLeft size={12} /> Chỉnh ghép cột
            </button>
            <button
              onClick={startImport}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-black font-semibold text-sm rounded-xl hover:bg-primary-dark transition-colors cursor-pointer"
            >
              <Rocket size={16} /> Bắt đầu import
            </button>
          </div>
        </div>
      )}

      {/* ═══════ STEP 4: Progress ═══════ */}
      {step === 'progress' && (
        <div className="space-y-4 animate-fade-in">
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
                <Loader2 size={14} className="animate-spin text-primary" />
                Đang nhập... {progress.current}/{progress.total} {tab === 'products' ? 'sản phẩm' : 'khách hàng'}
              </h3>
              <span className="text-[10px] text-text-muted">
                {progress.current > 0 && `~${Math.round(progress.current / ((Date.now() - (window as any).__importStart || Date.now()) / 1000) || 1)} /giây`}
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full h-3 bg-bg-app rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-gradient-to-r from-primary to-success rounded-full transition-all duration-300"
                style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
              />
            </div>

            {/* Live log */}
            <div className="bg-[#0D1117] rounded-xl p-3 h-52 overflow-y-auto font-mono text-[11px] space-y-0.5">
              {logs.map((log, i) => (
                <div key={i} className={`flex items-start gap-2 ${
                  log.status === 'inserted' ? 'text-green-400' :
                  log.status === 'updated' ? 'text-blue-400' :
                  log.status === 'skipped' ? 'text-yellow-400' : 'text-red-400'
                }`}>
                  <span className="shrink-0">
                    {log.status === 'inserted' ? '✅' :
                     log.status === 'updated' ? '🔄' :
                     log.status === 'skipped' ? '⚠️' : '❌'}
                  </span>
                  <span className="text-text-muted/60">[{String(log.idx).padStart(3, '0')}]</span>
                  <span className="truncate">{log.name}</span>
                  <span className="text-text-muted/40">—</span>
                  <span>{log.message}</span>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </div>
        </div>
      )}

      {/* ═══════ STEP 5: Complete ═══════ */}
      {step === 'complete' && results && (
        <div className="space-y-4 animate-fade-in">
          <div className="card text-center !py-8 border-success/20">
            <div className="w-16 h-16 rounded-full bg-success/15 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} className="text-success" />
            </div>
            <h2 className="text-lg font-bold text-text-main mb-1">Import hoàn tất!</h2>
            <p className="text-xs text-text-muted mb-6">Quá trình nhập dữ liệu đã kết thúc</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto mb-6">
              <div className="p-3 bg-success/10 rounded-xl">
                <p className="text-[10px] text-success font-medium">✅ Thêm mới</p>
                <p className="text-xl font-bold text-success">{results.inserted}</p>
              </div>
              <div className="p-3 bg-info/10 rounded-xl">
                <p className="text-[10px] text-info font-medium">🔄 Cập nhật</p>
                <p className="text-xl font-bold text-info">{results.updated}</p>
              </div>
              <div className="p-3 bg-warning/10 rounded-xl">
                <p className="text-[10px] text-warning font-medium">⚠️ Bỏ qua</p>
                <p className="text-xl font-bold text-warning">{results.skipped}</p>
              </div>
              <div className="p-3 bg-danger/10 rounded-xl">
                <p className="text-[10px] text-danger font-medium">❌ Lỗi</p>
                <p className="text-xl font-bold text-danger">{results.errors?.length || 0}</p>
              </div>
            </div>

            {/* Log detail toggle */}
            {logs.length > 0 && (
              <details className="text-left max-w-2xl mx-auto mb-6">
                <summary className="text-xs text-text-muted cursor-pointer hover:text-primary transition-colors flex items-center gap-1.5">
                  <ClipboardList size={12} /> Xem log đầy đủ ({logs.length} dòng)
                </summary>
                <div className="bg-[#0D1117] rounded-xl p-3 mt-2 max-h-60 overflow-y-auto font-mono text-[10px] space-y-0.5">
                  {logs.map((log, i) => (
                    <div key={i} className={`flex items-start gap-2 ${
                      log.status === 'inserted' ? 'text-green-400' :
                      log.status === 'updated' ? 'text-blue-400' :
                      log.status === 'skipped' ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      <span className="shrink-0">
                        {log.status === 'inserted' ? '✅' : log.status === 'updated' ? '🔄' : log.status === 'skipped' ? '⚠️' : '❌'}
                      </span>
                      <span className="text-text-muted/60">[{String(log.idx).padStart(3, '0')}]</span>
                      <span className="truncate">{log.name}</span>
                      <span className="text-text-muted/40">—</span>
                      <span>{log.message}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}

            <div className="flex items-center justify-center gap-3">
              <button onClick={resetAll} className="px-5 py-2.5 bg-bg-app border border-border-muted rounded-xl text-xs font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer">
                Import thêm
              </button>
              <button
                onClick={() => navigate(tab === 'products' ? '/products' : '/customers')}
                className="px-5 py-2.5 bg-primary text-black rounded-xl text-xs font-bold hover:bg-primary-dark transition-colors cursor-pointer"
              >
                → Đến trang {tab === 'products' ? 'Sản phẩm' : 'Khách hàng'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
