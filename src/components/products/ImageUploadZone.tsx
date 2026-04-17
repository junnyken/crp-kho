import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from 'react';
import { Camera, X, Check, RefreshCw, ImagePlus, AlertCircle } from 'lucide-react';

export interface ImageFile {
  id: string;
  file: File;
  preview: string;
  status: 'idle' | 'selected' | 'uploading' | 'done' | 'error';
  progress: number;
  url?: string;       // ← final URL to persist (base64 data URL or external link)
  errorMsg?: string;
}

interface ImageUploadZoneProps {
  images: ImageFile[];
  onChange: (images: ImageFile[]) => void;
  maxImages?: number;
  productId?: string;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_PX = 600; // Resize to max 600px to keep base64 small

/**
 * Convert a File to a resized base64 data URL
 */
function fileToBase64(file: File, maxSize = MAX_SIZE_PX): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Resize
        let w = img.width;
        let h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w > h) { h = Math.round(h * maxSize / w); w = maxSize; }
          else { w = Math.round(w * maxSize / h); h = maxSize; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Không đọc được ảnh'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Không đọc được file'));
    reader.readAsDataURL(file);
  });
}

export default function ImageUploadZone({ images, onChange, maxImages = 3 }: ImageUploadZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const imagesRef = useRef<ImageFile[]>(images);
  imagesRef.current = images;

  const addFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files)
      .filter(f => ACCEPTED_TYPES.includes(f.type))
      .slice(0, maxImages - imagesRef.current.length);
    if (arr.length === 0) return;

    const newImages: ImageFile[] = arr.map(file => ({
      id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      file,
      preview: URL.createObjectURL(file),
      status: 'uploading' as const,
      progress: 30,
    }));

    const updated = [...imagesRef.current, ...newImages].slice(0, maxImages);
    onChange(updated);

    // Convert each to base64 data URL (no external server needed)
    newImages.forEach(img => {
      processImage(img.id, img.file);
    });
  }, [maxImages, onChange]);

  const processImage = async (imgId: string, file: File) => {
    try {
      const dataUrl = await fileToBase64(file);

      // Mark done with data URL as the persisted value
      onChange(imagesRef.current.map(i =>
        i.id === imgId ? { ...i, status: 'done' as const, progress: 100, url: dataUrl, preview: dataUrl } : i
      ));
    } catch (err: any) {
      console.error('Image processing failed:', err);
      onChange(imagesRef.current.map(i =>
        i.id === imgId ? { ...i, status: 'error' as const, progress: 0, errorMsg: err.message } : i
      ));
    }
  };

  const removeImage = (id: string) => {
    const img = images.find(i => i.id === id);
    if (img && img.preview.startsWith('blob:')) URL.revokeObjectURL(img.preview);
    onChange(images.filter(i => i.id !== id));
  };

  const retryUpload = (id: string) => {
    const img = imagesRef.current.find(i => i.id === id);
    if (!img) return;
    onChange(imagesRef.current.map(i => i.id === id ? { ...i, status: 'uploading' as const, progress: 10, errorMsg: undefined } : i));
    processImage(id, img.file);
  };

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = useCallback((e: DragEvent) => { e.preventDefault(); setIsDragOver(true); }, []);
  const handleDragLeave = useCallback(() => setIsDragOver(false), []);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = '';
  };

  const canAddMore = images.length < maxImages;

  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-text-main flex items-center gap-2">
        <ImagePlus size={16} className="text-primary" />
        Hình ảnh sản phẩm
      </label>

      {/* Drop zone */}
      {canAddMore && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center gap-2 cursor-pointer transition-all duration-200
            ${isDragOver
              ? 'border-[#C8E600] bg-[#C8E600]/5'
              : 'border-[#2D333B] hover:border-[#C8E600]/50 hover:bg-[#C8E600]/5'
            }`}
        >
          <Camera size={32} className="text-text-muted" />
          <p className="text-sm text-text-main">Kéo thả ảnh vào đây</p>
          <p className="text-xs text-text-muted">hoặc</p>
          <button
            type="button"
            className="px-3 py-1.5 text-xs font-semibold border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors"
          >
            Chọn từ máy tính
          </button>
          <p className="text-[10px] text-text-muted mt-1">JPG, PNG, WEBP — Tối đa {maxImages} ảnh</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        multiple
        className="hidden"
        onChange={handleInputChange}
      />

      {/* Preview grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {images.map((img, idx) => (
            <div key={img.id} className={`relative group rounded-xl overflow-hidden bg-bg-app border transition-all
              ${img.status === 'error' ? 'border-danger' : 'border-border-muted'}
            `}>
              {/* Thumbnail */}
              <div className="w-full h-20 relative">
                <img
                  src={img.url || img.preview}
                  alt={`Preview ${idx + 1}`}
                  className="w-full h-full object-cover"
                />

                {/* Upload progress overlay */}
                {img.status === 'uploading' && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${img.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Done checkmark */}
                {img.status === 'done' && (
                  <div className="absolute top-1 left-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                    <Check size={12} className="text-white" />
                  </div>
                )}

                {/* Remove button */}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removeImage(img.id); }}
                  className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <X size={10} className="text-white" />
                </button>
              </div>

              {/* Primary badge */}
              {idx === 0 && (
                <div className="absolute bottom-0 left-0 right-0 bg-primary/90 text-black text-[9px] font-bold text-center py-0.5">
                  Ảnh chính
                </div>
              )}

              {/* Error retry */}
              {img.status === 'error' && (
                <button
                  type="button"
                  onClick={() => retryUpload(img.id)}
                  className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center cursor-pointer gap-1"
                >
                  <span className="flex items-center gap-1 text-xs text-red-400 font-semibold">
                    <RefreshCw size={12} /> Thử lại
                  </span>
                  {img.errorMsg && <span className="text-[8px] text-red-300 max-w-full truncate px-2">{img.errorMsg}</span>}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
