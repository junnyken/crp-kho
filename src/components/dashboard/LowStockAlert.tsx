import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { Product } from '../../types';

interface Props { products: Product[]; loading?: boolean; }

export default function LowStockAlert({ products, loading }: Props) {
  if (loading) {
    return (
      <div className="card h-full">
        <div className="h-3 skeleton w-32 mb-4" />
        {[1,2,3].map(i => <div key={i} className="h-10 skeleton mb-2 rounded-xl" />)}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="card h-full flex flex-col items-center justify-center py-8 text-center">
        <div className="text-3xl mb-2">🎉</div>
        <p className="text-sm font-semibold text-text-main">Tất cả hàng đều đủ tồn kho</p>
        <p className="text-xs text-text-muted mt-1">Không có sản phẩm nào dưới mức tối thiểu</p>
      </div>
    );
  }

  return (
    <div className="card h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
          <AlertTriangle size={14} className="text-danger" /> Cảnh báo tồn kho thấp
        </h3>
        <span className="px-2 py-0.5 bg-danger/15 text-danger text-[10px] font-bold rounded-full">{products.length} SP</span>
      </div>
      <div className="space-y-2">
        {products.map(p => {
          const pct = Math.max((p.current_stock / p.min_stock) * 100, 5);
          return (
            <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-danger/5 border border-danger/20 group">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-text-main truncate">{p.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 bg-border-muted rounded-full h-1.5 overflow-hidden max-w-[80px]">
                    <div className="h-full bg-danger rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-[10px] text-danger font-bold">{p.current_stock}/{p.min_stock} {p.unit}</span>
                </div>
              </div>
              <button className="px-2 py-1 bg-danger/10 text-danger text-[10px] font-semibold rounded-lg hover:bg-danger/20 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1">
                Nhập kho <ArrowRight size={10} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
