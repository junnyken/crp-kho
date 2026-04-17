import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, Loader2, PackageSearch, DollarSign, ArchiveRestore, ImagePlus } from 'lucide-react';
import Modal from '../ui/Modal';
import ImageUploadZone, { type ImageFile } from './ImageUploadZone';
import { formatVND } from '../../utils/format';
import { createProduct, getCategories, updateProduct } from '../../services/product.service.js';

// ─── Schema ───
const productSchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên hàng hoá'),
  sku: z.string().min(1, 'Vui lòng nhập SKU'),
  categoryId: z.string().min(1, 'Vui lòng chọn danh mục'),
  unit: z.string().min(1, 'Vui lòng nhập đơn vị tính'),
  sale_price: z.coerce.number().min(0, 'Giá bán không hợp lệ'),
  cost_price: z.coerce.number().min(0, 'Giá nhập không hợp lệ'),
  current_stock: z.coerce.number().min(0, 'Tồn kho không hợp lệ'),
  min_stock: z.coerce.number().min(0, 'Tồn kho tối thiểu không hợp lệ'),
  description: z.string().optional(),
  barcode: z.string().optional(),
  brand: z.string().optional(),
  origin: z.string().optional(),
  storage_location: z.string().optional(),
  unit_box: z.string().optional(),
  qty_per_box: z.coerce.number().optional(),
  unit_pack: z.string().optional(),
  qty_per_pack: z.coerce.number().optional(),
  unit_single: z.string().optional(),
  cost_box: z.coerce.number().optional(),
  price_box: z.coerce.number().optional(),
  price_pack: z.coerce.number().optional(),
  price_single: z.coerce.number().optional(),
});

const defaultGroceryValues = {
  barcode: '', brand: '', origin: '', storage_location: '',
  unit_box: 'thùng', qty_per_box: 30,
  unit_pack: 'lốc', qty_per_pack: 10,
  unit_single: 'gói',
  cost_box: 0, price_box: 0, price_pack: 0, price_single: 0,
};

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitSuccess?: () => void;
  editProduct?: any;
}

export default function ProductFormModal({ open, onClose, onSubmitSuccess, editProduct }: ProductFormModalProps) {
  const [categories, setCategories] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'info' | 'price' | 'stock'>('info');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '', sku: '', categoryId: '', unit: 'gói',
      sale_price: 0, cost_price: 0, current_stock: 0, min_stock: 0, description: '',
      ...defaultGroceryValues,
    },
  });

  useEffect(() => {
    getCategories().then(res => {
      if (res.success && res.data?.length) {
        setCategories(res.data);
        if (!editProduct) setValue('categoryId', res.data[0].id);
      }
    }).catch(() => {});
  }, [setValue, editProduct]);

  useEffect(() => {
    if (open && editProduct) {
      setActiveTab('info');
      reset({
        name: editProduct.name || '',
        sku: editProduct.sku || '',
        categoryId: editProduct.category_id || categories[0]?.id || '',
        unit: editProduct.unit || 'gói',
        sale_price: editProduct.sale_price || 0,
        cost_price: editProduct.cost_price || 0,
        current_stock: editProduct.current_stock || 0,
        min_stock: editProduct.min_stock || 0,
        description: editProduct.description || '',
        barcode: editProduct.barcode || '',
        brand: editProduct.brand || '',
        origin: editProduct.origin || '',
        storage_location: editProduct.storage_location || '',
        unit_box: editProduct.unit_box || 'thùng',
        qty_per_box: editProduct.qty_per_box || 30,
        unit_pack: editProduct.unit_pack || 'lốc',
        qty_per_pack: editProduct.qty_per_pack || 10,
        unit_single: editProduct.unit_single || 'gói',
        cost_box: editProduct.cost_box || 0,
        price_box: editProduct.price_box || 0,
        price_pack: editProduct.price_pack || 0,
        price_single: editProduct.price_single || 0,
      });

      // Load existing images into ImageUploadZone
      if (editProduct.images && editProduct.images.length > 0) {
        setImages(editProduct.images.map((url: string, index: number) => ({
          id: `existing_${index}`,
          file: new File([], 'existing_image.jpg'), // fake file for typing
          preview: url,
          url: url,
          status: 'done',
          progress: 100
        })));
      } else if (editProduct.image_url) {
        setImages([{
          id: `existing_0`,
          file: new File([], 'existing_image.jpg'), // fake file
          preview: editProduct.image_url,
          url: editProduct.image_url,
          status: 'done',
          progress: 100
        }]);
      } else {
        setImages([]);
      }

    } else if (open && !editProduct) {
      setActiveTab('info');
      reset({
        name: '', sku: '', categoryId: categories[0]?.id || '',
        unit: 'gói', sale_price: 0, cost_price: 0, current_stock: 0, min_stock: 0, description: '',
        ...defaultGroceryValues,
      });
      setImages([]);
    }
  }, [open, editProduct, reset, categories]);

  // ── Images ──
  const [images, setImages] = useState<ImageFile[]>([]);

  // ── Margin preview ──
  const salePrice = watch('sale_price');
  const costPrice = watch('cost_price');
  const margin = useMemo(() => {
    const sp = Number(salePrice) || 0;
    const cp = Number(costPrice) || 0;
    if (sp <= 0 || cp < 0 || sp <= cp) return null;
    const profit = sp - cp;
    const pct = ((profit / sp) * 100).toFixed(1);
    return { pct, profit };
  }, [salePrice, costPrice]);

  // ── Loading & Error ──
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // ── Submit ──
  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        name: data.name,
        sku: data.sku,
        category_id: data.categoryId,
        description: data.description,
        cost_price: data.cost_price,
        sale_price: data.sale_price,
        current_stock: data.current_stock,
        min_stock: data.min_stock,
        unit: data.unit,
        variants: [], // Removed variants to keep UI simple
        barcode: data.barcode || null,
        brand: data.brand || null,
        origin: data.origin || null,
        storage_location: data.storage_location || null,
        unit_box: data.unit_box || null,
        qty_per_box: data.qty_per_box || 1,
        unit_pack: data.unit_pack || null,
        qty_per_pack: data.qty_per_pack || 1,
        unit_single: data.unit_single || null,
        cost_box: data.cost_box || 0,
        price_box: data.price_box || 0,
        price_pack: data.price_pack || 0,
        price_single: data.price_single || 0,
      };
      
      const res = editProduct 
        ? await updateProduct(editProduct.id, payload, images)
        : await createProduct(payload, images);
        
      if (!res.success) throw new Error(res.message || 'Lỗi lưu hàng hoá');

      handleReset();
      onClose();
      if (onSubmitSuccess) onSubmitSuccess();
    } catch (error: any) {
      console.error('Lỗi khi thêm hàng hoá:', error);
      setSubmitError(error?.message || 'Lỗi không xác định');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    reset();
    setImages([]);
    setActiveTab('info');
  };

  // ── Input classes ──
  const inputCls = 'w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 text-lg font-bold text-text-main transition-all';
  const labelCls = 'text-base font-bold text-text-main block mb-2';

  return (
    <Modal open={open} onClose={onClose} title={editProduct ? "Chỉnh Sửa Hàng Hoá" : "Thêm Hàng Hoá Mới"} maxWidth="max-w-[95vw] lg:max-w-[1200px]">
      <div className="flex flex-col bg-white rounded-2xl min-h-[85vh]">
        {/* Custom Tabs Navigation */}
        <div className="flex border-b border-gray-200 mb-5">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`flex-1 py-3 px-4 font-bold text-sm flex justify-center items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'info' ? 'border-primary text-primary bg-orange-50' : 'border-transparent text-text-muted hover:text-text-main'
            }`}
          >
            <PackageSearch size={18} /> THÔNG TIN
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('price')}
            className={`flex-1 py-3 px-4 font-bold text-sm flex justify-center items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'price' ? 'border-primary text-primary bg-orange-50' : 'border-transparent text-text-muted hover:text-text-main'
            }`}
          >
            <DollarSign size={18} /> GIÁ BÁN
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stock')}
            className={`flex-1 py-3 px-4 font-bold text-sm flex justify-center items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'stock' ? 'border-primary text-primary bg-orange-50' : 'border-transparent text-text-muted hover:text-text-main'
            }`}
          >
            <ArchiveRestore size={18} /> KHO & KHÁC
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 px-1">
          {/* TAB 1: THÔNG TIN CƠ BẢN */}
          <div className={activeTab === 'info' ? 'block animate-fade-in' : 'hidden'}>
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>Tên hàng hoá *</label>
                  <input {...register('name')} className={inputCls} placeholder="VD: Mì Hảo Hảo tôm chua cay" autoFocus />
                  {errors.name && <p className="text-xs text-danger mt-1 font-semibold">{errors.name.message}</p>}
                </div>
                <div>
                  <label className={labelCls}>Mã vạch (Barcode)</label>
                  <div className="flex gap-2">
                    <input {...register('barcode')} className={inputCls} placeholder="Tít mã vạch vào đây..." />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className={labelCls}>Danh mục *</label>
                  <select {...register('categoryId')} className={inputCls}>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  {errors.categoryId && <p className="text-xs text-danger mt-1 font-semibold">{errors.categoryId.message}</p>}
                </div>
                <div>
                  <label className={labelCls}>Mã SKU *</label>
                  <input {...register('sku')} className={inputCls} placeholder="VD: MI-HH-001" />
                  {errors.sku && <p className="text-xs text-danger mt-1 font-semibold">{errors.sku.message}</p>}
                </div>
                <div>
                  <label className={labelCls}>Thương hiệu</label>
                  <input {...register('brand')} className={inputCls} placeholder="VD: Acecook" />
                </div>
              </div>

              <div className="pt-2 border-t border-border-muted/50">
                <ImageUploadZone images={images} onChange={setImages} maxImages={3} />
              </div>
            </div>
            
            <div className="mt-6 flex justify-end">
               <button type="button" onClick={() => setActiveTab('price')} className="btn-primary py-2.5 px-6 font-bold shadow-lg shadow-primary/20 cursor-pointer">
                 Tiếp tục: Cài đặt Giá &#8594;
               </button>
            </div>
          </div>

          {/* TAB 2: GIÁ BÁN & QUY ĐỔI */}
          <div className={activeTab === 'price' ? 'block animate-fade-in' : 'hidden'}>
            <div className="space-y-6">
              <div className="p-5 bg-warning/5 border-2 border-warning/20 rounded-2xl space-y-4">
                <h4 className="text-base font-bold text-warning flex items-center gap-2">📦 Bán Lẻ (Bắt buộc)</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className={labelCls}>Đơn vị Lẻ *</label>
                    <input {...register('unit')} className={inputCls} placeholder="VD: gói, chai, lon" />
                    {errors.unit && <p className="text-xs text-danger mt-1 font-semibold">{errors.unit.message}</p>}
                  </div>
                  <div>
                    <label className={labelCls}>Giá nhập (Lẻ) *</label>
                    <input type="number" {...register('cost_price', { valueAsNumber: true })} className={inputCls} />
                    {errors.cost_price && <p className="text-xs text-danger mt-1 font-semibold">{errors.cost_price.message}</p>}
                  </div>
                  <div>
                    <label className={labelCls}>Giá bán (Lẻ) *</label>
                    <input type="number" {...register('sale_price', { valueAsNumber: true })} className={inputCls} />
                    {errors.sale_price && <p className="text-xs text-danger mt-1 font-semibold">{errors.sale_price.message}</p>}
                  </div>
                </div>
                {margin && (
                  <p className="text-sm font-bold text-green-400 mt-2">
                    💰 Lãi Lẻ: {margin.pct}% ({formatVND(margin.profit)} / SP)
                  </p>
                )}
              </div>

              <div className="p-5 bg-blue-500/5 border-2 border-blue-500/20 rounded-2xl space-y-4">
                <h4 className="text-base font-bold text-blue-400 flex items-center gap-2">📦 Bán theo Lốc / Thùng (Tuỳ chọn)</h4>
                
                {/* Lốc */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end bg-blue-500/10 p-4 rounded-xl">
                  <div>
                    <label className={labelCls}>Tên Đ.Vị (Lốc)</label>
                    <input {...register('unit_pack')} className={inputCls} placeholder="lốc, dây" />
                  </div>
                  <div>
                    <label className={labelCls}>Bao nhiêu Lẻ?</label>
                    <input type="number" {...register('qty_per_pack', { valueAsNumber: true })} className={inputCls} placeholder="VD: 10" />
                  </div>
                  <div className="col-span-2">
                    <label className={labelCls}>Giá bán 1 Lốc</label>
                    <input type="number" {...register('price_pack', { valueAsNumber: true })} className={inputCls} placeholder="Để trống nếu không bán lốc" />
                  </div>
                </div>

                {/* Thùng */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end bg-purple-500/10 p-4 rounded-xl mt-3">
                  <div>
                    <label className={labelCls}>Tên Đ.Vị (Thùng)</label>
                    <input {...register('unit_box')} className={inputCls} placeholder="thùng, két" />
                  </div>
                  <div>
                    <label className={labelCls}>Bao nhiêu Lẻ?</label>
                    <input type="number" {...register('qty_per_box', { valueAsNumber: true })} className={inputCls} placeholder="VD: 30" />
                  </div>
                  <div className="md:col-span-1">
                    <label className={labelCls}>Giá Nhập Thùng</label>
                    <input type="number" {...register('cost_box', { valueAsNumber: true })} className={inputCls} />
                  </div>
                  <div className="md:col-span-1">
                    <label className={labelCls}>Giá Bán Thùng</label>
                    <input type="number" {...register('price_box', { valueAsNumber: true })} className={inputCls} />
                  </div>
                </div>

              </div>
            </div>

            <div className="mt-6 flex justify-between">
               <button type="button" onClick={() => setActiveTab('info')} className="px-6 py-2.5 bg-bg-sidebar border-2 border-border-muted rounded-xl font-bold cursor-pointer hover:bg-border-muted">&#8592; Quay lại</button>
               <button type="button" onClick={() => setActiveTab('stock')} className="btn-primary py-2.5 px-6 font-bold shadow-lg shadow-primary/20 cursor-pointer">
                 Tiếp tục: Kho & Khác &#8594;
               </button>
            </div>
          </div>

          {/* TAB 3: TỒN KHO & BẢO QUẢN */}
          <div className={activeTab === 'stock' ? 'block animate-fade-in' : 'hidden'}>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-4 border-2 border-border-muted rounded-xl bg-bg-app">
                  <label className={labelCls}>Tồn kho Lẻ hiện tại *</label>
                  <input type="number" {...register('current_stock', { valueAsNumber: true })} className={`${inputCls} text-lg font-black text-center`} />
                  <p className="text-[11px] text-text-muted mt-2 text-center">Ghi chú: Nên nhập số lượng theo Đơn vị Lẻ.</p>
                </div>
                <div className="p-4 border-2 border-border-muted rounded-xl bg-bg-app">
                  <label className={labelCls}>Cảnh báo hết hàng khi dưới *</label>
                  <input type="number" {...register('min_stock', { valueAsNumber: true })} className={`${inputCls} text-lg font-black text-center`} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>Xuất xứ</label>
                  <input {...register('origin')} className={inputCls} placeholder="VD: Việt Nam, Thái Lan" />
                </div>
                <div>
                  <label className={labelCls}>Vị trí Kệ / Kho</label>
                  <input {...register('storage_location')} className={inputCls} placeholder="VD: Kệ A1, Kho lạnh" />
                </div>
              </div>

              <div>
                <label className={labelCls}>Mô tả thêm (Tuỳ chọn)</label>
                <textarea {...register('description')} rows={3} className={`${inputCls} resize-none`} placeholder="Ghi chú thêm về hàng hoá..." />
              </div>
            </div>

            {submitError && (
              <div className="p-3 bg-danger/10 border-2 border-danger/20 rounded-xl mt-4">
                <p className="text-sm font-bold text-danger">❌ {submitError}</p>
              </div>
            )}
          </div>

          {/* Nút Hủy / Lưu (Luôn hiện ở hàng dưới cùng) */}
          <div className="flex items-center justify-end gap-3 pt-5 border-t border-border-muted mt-6">
            <button
              type="button"
              onClick={() => { handleReset(); onClose(); }}
              disabled={isSubmitting}
              className="px-6 py-3 font-bold text-sm text-text-main bg-bg-app border-2 border-border-muted rounded-xl hover:bg-border-muted transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button disabled={isSubmitting} type="submit" className="btn-primary px-8 py-3 font-black text-base shadow-xl shadow-primary/30 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2">
              {isSubmitting && <Loader2 size={18} className="animate-spin" />}
              {isSubmitting ? 'ĐANG LƯU...' : editProduct ? '✔️ CẬP NHẬT' : '✔️ LƯU HÀNG HOÁ'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
