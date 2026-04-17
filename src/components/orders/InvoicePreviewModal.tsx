import { useRef } from 'react';
import { X, Download, Printer } from 'lucide-react';
import { generateInvoiceHTML, DEFAULT_SETTINGS } from '../../utils/exportInvoicePDF';
import type { InvoiceOrder } from '../../utils/exportInvoicePDF';

interface Props {
  open: boolean;
  onClose: () => void;
  order: InvoiceOrder;
}

export default function InvoicePreviewModal({ open, onClose, order }: Props) {
  const printRef = useRef<HTMLDivElement>(null);

  if (!open) return null;

  const html = generateInvoiceHTML(order, DEFAULT_SETTINGS);

  function handlePrint() {
    const printWindow = window.open('', '_blank', 'width=800,height=1000');
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Phiếu xác nhận mua hàng — ${order.code}</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
        <style>
          body { margin: 0; padding: 0; background: #fff; }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
          @page { margin: 10mm; size: A4 portrait; }
        </style>
      </head>
      <body>${html}</body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => { printWindow.focus(); printWindow.print(); }, 500);
  }

  function handleDownload() {
    const blob = new Blob([`
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><title>Phiếu mua hàng — ${order.code}</title>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
      <style>body{margin:0;padding:0;background:#fff}@page{margin:10mm;size:A4 portrait}</style></head>
      <body>${html}</body></html>
    `], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PhieuMuaHang-${order.code}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="w-full max-w-[820px] bg-bg-card border border-border-muted rounded-2xl overflow-hidden my-8 animate-fade-in" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border-muted/50">
          <h3 className="text-sm font-bold text-text-main">Xem trước phiếu mua hàng</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-border-muted text-text-muted cursor-pointer"><X size={16} /></button>
        </div>

        {/* Preview */}
        <div className="p-6 overflow-y-auto max-h-[70vh] bg-[#f5f5f5]">
          <div ref={printRef} className="bg-white rounded-xl shadow-lg mx-auto" style={{ maxWidth: 780 }} dangerouslySetInnerHTML={{ __html: html }} />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border-muted/50">
          <button onClick={handleDownload} className="flex items-center gap-1.5 px-4 py-2 bg-bg-app border border-border-muted rounded-xl text-xs font-semibold text-text-muted hover:text-text-main transition-colors cursor-pointer">
            <Download size={13} /> Tải HTML
          </button>
          <button onClick={handlePrint} className="btn-primary flex items-center gap-1.5 !text-xs !py-2">
            <Printer size={13} /> In ngay
          </button>
        </div>
      </div>
    </div>
  );
}
