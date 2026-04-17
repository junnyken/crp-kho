import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Upload, X, FileSpreadsheet, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabaseClient';

interface ImportExcelModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportExcelModal({ open, onClose, onSuccess }: ImportExcelModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorInfo, setErrorInfo] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadTemplate = () => {
    // Tạo 1 dòng mẫu
    const ws = XLSX.utils.json_to_sheet([{
      "Tên hàng hoá": "Bia Tiger Nâu",
      "Mã vạch": "8934567891",
      "Danh mục": "Bia & Rượu",
      "Đơn vị (Lẻ)": "lon",
      "Giá Nhập Lẻ": 15000,
      "Giá Bán Lẻ": 17000,
      "Tồn kho": 240,
      "Đơn vị Thùng": "thùng",
      "Số lượng (Lẻ -> Thùng)": 24,
      "Giá Bán Thùng": 350000
    }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSach");
    XLSX.writeFile(wb, "TapHoaPro_MauNhapHang.xlsx");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setErrorInfo(null);
      setSuccessCount(0);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    setErrorInfo(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const ws = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws) as any[];

      if (rows.length === 0) throw new Error("File Excel rỗng.");

      // Lấy danh mục để map
      const { data: cats } = await supabase.from('categories').select('id, name');
      const catMap: Record<string, string> = {};
      cats?.forEach(c => { catMap[c.name.trim().toLowerCase()] = c.id; });

      // Lọc các rows hợp lệ
      const productsToInsert = [];
      const failCount = 0;

      for (const row of rows) {
        const name = row['Tên hàng hoá'] || row['Ten hang hoa'];
        const catName = row['Danh mục'] || row['Danh muc'];
        const unit = row['Đơn vị (Lẻ)'] || row['Don vi (Le)'] || 'cái';
        if (!name) continue; // Bỏ qua dòng trống

        // Tìm category id, mặc định là Khác
        let catId = (cats && cats.length > 0) ? cats[0].id : null;
        if (catName) {
          const match = catMap[catName.trim().toLowerCase()];
          if (match) catId = match;
        }

        const sku = `IM-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString().slice(-4)}`;

        productsToInsert.push({
          name: typeof name === 'string' ? name : String(name),
          sku: sku,
          category_id: catId,
          barcode: row['Mã vạch'] ? String(row['Mã vạch']) : null,
          unit: typeof unit === 'string' ? unit : String(unit),
          cost_price: Number(row['Giá Nhập Lẻ']) || 0,
          sale_price: Number(row['Giá Bán Lẻ']) || 0,
          current_stock: Number(row['Tồn kho']) || 0,
          min_stock: 5,
          unit_box: row['Đơn vị Thùng'] ? String(row['Đơn vị Thùng']) : null,
          qty_per_box: Number(row['Số lượng (Lẻ -> Thùng)']) || 1,
          cost_box: 0,
          price_box: Number(row['Giá Bán Thùng']) || 0,
          unit_pack: null,
          qty_per_pack: 1,
          price_pack: 0,
        });
      }

      if (productsToInsert.length === 0) throw new Error("Không tìm thấy hàng hoá nào hợp lệ trong file!");

      // Insert hàng loạt (upsert theo sku, thực ra sku random nên là insert)
      const { error } = await supabase.from('products').insert(productsToInsert);
      if (error) throw error;

      setSuccessCount(productsToInsert.length);
      setTimeout(() => {
        onSuccess();
        onClose();
        setFile(null);
        setSuccessCount(0);
      }, 2000);

    } catch (err: any) {
      setErrorInfo(err.message || 'Lỗi đọc file Excel.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Nhập Hàng Loạt Từ Excel" maxWidth="max-w-2xl">
      <div className="space-y-6 animate-fade-in p-2">
        {successCount > 0 ? (
          <div className="flex flex-col items-center justify-center py-10 bg-success/10 rounded-2xl border-2 border-success/30">
            <CheckCircle2 size={64} className="text-success mb-4" />
            <h2 className="text-2xl font-black text-success">THÀNH CÔNG!</h2>
            <p className="text-text-main font-medium mt-2">Đã nạp {successCount} sản phẩm vào máy. Tự động đóng...</p>
          </div>
        ) : (
          <>
            {/* Download Template Alert */}
            <div className="bg-blue-500/10 border-2 border-blue-500/20 p-4 rounded-xl flex items-start gap-4">
              <FileSpreadsheet size={28} className="text-blue-400 shrink-0 mt-1" />
              <div>
                <h4 className="text-base font-bold text-blue-400">Bước 1: Tải File Excel Mẫu</h4>
                <p className="text-sm text-text-muted mt-1 leading-relaxed">
                  Để đảm bảo phần mềm đọc đúng, bạn nên tải file mẫu về, mở lên bằng máy tính và gõ danh sách hàng hoá vào nhé.
                </p>
                <button onClick={handleDownloadTemplate} className="mt-3 px-4 py-2 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-600 transition-colors cursor-pointer text-sm">
                  ⬇ Bấm Tải File Mẫu
                </button>
              </div>
            </div>

            {/* Upload Area */}
            <div>
              <h4 className="text-base font-bold text-text-main mb-3">Bước 2: Tải lên thư mục của bạn</h4>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`border-4 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all ${file ? 'border-primary bg-primary/5' : 'border-border-muted hover:border-primary/50 hover:bg-bg-card'}`}
              >
                <Upload size={48} className={file ? 'text-primary' : 'text-text-muted'} />
                {file ? (
                  <div className="text-center">
                    <p className="text-lg font-bold text-primary">{file.name}</p>
                    <p className="text-sm text-text-muted mt-1">Đã chọn file. Sẵn sàng!</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-lg font-bold text-text-main">Bấm vào đây để chọn File Excel</p>
                    <p className="text-sm text-text-muted mt-1">Chấp nhận định dạng .xlsx, .xls, .csv</p>
                  </div>
                )}
                <input ref={fileInputRef} type="file" accept=".xlsx, .xls, .csv" onChange={handleFileChange} className="hidden" />
              </div>
            </div>

            {errorInfo && (
              <div className="flex items-center gap-2 p-3 bg-danger/10 border border-danger/30 rounded-lg">
                <AlertTriangle size={20} className="text-danger shrink-0" />
                <p className="text-sm font-bold text-danger">{errorInfo}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-5 border-t border-border-muted">
              <button type="button" onClick={onClose} disabled={isUploading} className="px-5 py-2.5 font-bold text-text-main bg-bg-app border-2 border-border-muted rounded-xl hover:bg-border-muted transition-colors cursor-pointer">
                Đóng lại
              </button>
              <button 
                type="button" 
                onClick={handleUpload}
                disabled={!file || isUploading}
                className="btn-primary px-8 py-2.5 font-bold shadow-lg shadow-primary/20 cursor-pointer disabled:opacity-30 flex items-center gap-2"
              >
                {isUploading && <Loader2 size={18} className="animate-spin" />}
                {isUploading ? 'ĐANG TẢI LÊN...' : '🚀 TIẾN HÀNH NHẬP'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
