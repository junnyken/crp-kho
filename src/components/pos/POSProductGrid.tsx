import { KeyboardEvent } from 'react';
import { Package } from 'lucide-react';
import { formatVND } from '../../utils/format';

interface POSProductGridProps {
  products: any[];
  onAdd: (product: any) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

export default function POSProductGrid({ products, onAdd, searchTerm, setSearchTerm }: POSProductGridProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm) {
      const exactMatch = products.find(p => p.barcode === searchTerm || p.sku === searchTerm);
      if (exactMatch) {
        onAdd(exactMatch);
        setSearchTerm('');
      }
    }
  };

  const searchTokens = searchTerm.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const filtered = products.filter(p => {
    if (searchTokens.length === 0) return true;
    
    // Ưu tiên khớp chính xác barcode
    if (p.barcode?.includes(searchTerm)) return true;

    const nameLower = p.name.toLowerCase();
    const skuLower = p.sku?.toLowerCase() || '';

    // Bắt buộc TẤT CẢ các từ khóa phải xuất hiện trong tên hoặc sku
    return searchTokens.every(token => 
      nameLower.includes(token) || skuLower.includes(token)
    );
  });

  const getStockColor = (stock: number) => {
    if (stock <= 0) return 'bg-red-100 text-red-600';
    if (stock <= 5) return 'bg-amber-100 text-amber-700';
    return 'bg-emerald-100 text-emerald-700';
  };

  return (
    <div className="flex flex-col h-full bg-bg-app p-4">
      {/* Search Bar */}
      <input 
        type="text"
        autoFocus
        placeholder="Tìm tên, mã hoặc quét mã vạch (Enter)..."
        className="w-full bg-white border-2 border-gray-200 rounded-xl px-4 py-3 text-text-main placeholder-text-muted mb-4 focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all shadow-sm"
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      {/* Grid */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map(product => {
            const outOfStock = product.current_stock <= 0;
            return (
              <div 
                key={product.id} 
                onClick={() => !outOfStock && onAdd(product)}
                className={`bg-white border rounded-xl p-3 transition-all relative ${
                  outOfStock 
                    ? 'border-gray-200 opacity-50 cursor-not-allowed' 
                    : 'border-gray-200 cursor-pointer hover:border-primary/50 hover:shadow-md active:scale-95'
                }`}
              >
                {/* Stock Badge */}
                <span className={`absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded-md text-[10px] font-bold ${getStockColor(product.current_stock)}`}>
                  {outOfStock ? 'Hết' : `Còn: ${product.current_stock}`}
                </span>

                {/* Product Image */}
                <div className="w-full aspect-square bg-gray-50 rounded-lg flex items-center justify-center mb-2 overflow-hidden text-gray-300">
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <Package size={32} />
                  )}
                </div>

                <h4 className="text-sm font-semibold text-text-main leading-tight line-clamp-2 min-h-[2.25rem]">
                  {product.name}
                </h4>
                <p className="text-[10px] text-text-muted mt-0.5 truncate">{product.sku}</p>
                <p className="text-primary font-bold text-base mt-1">{formatVND(product.sale_price)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
