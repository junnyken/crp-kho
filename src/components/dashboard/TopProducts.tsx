import { Package } from 'lucide-react';
import { formatVND } from '../../utils/format';
import type { Product } from '../../types';

interface Props { products: (Product & { totalSold?: number; sold_count?: number })[]; loading?: boolean; }

export default function TopProducts({ products, loading }: Props) {
  if (loading) {
    return (
      <div className="card h-full">
        <div className="h-3 skeleton w-28 mb-4" />
        {[1,2,3,4,5].map(i => <div key={i} className="h-12 skeleton mb-2 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="card h-full">
      <h3 className="text-sm font-semibold text-text-main mb-3 flex items-center gap-2">
        <Package size={14} className="text-primary" /> Top Sản phẩm
      </h3>
      <div className="space-y-1.5">
        {products.map((p, i) => (
          <div key={p.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-bg-app/40 border border-border-muted/40 hover:border-primary/30 transition-colors cursor-pointer">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
              i === 0 ? 'bg-primary text-black' : 'bg-border-muted text-text-muted'
            }`}>{i + 1}</span>
            <div className="w-8 h-8 rounded-lg bg-bg-card border border-border-muted flex items-center justify-center shrink-0">
              <Package size={12} className="text-text-muted/40" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-text-main truncate">{p.name}</p>
              <p className="text-[10px] text-text-muted">{p.categories?.name}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-bold text-primary">{p.totalSold || p.sold_count || 0} {p.unit}</p>
              <p className="text-[10px] text-text-muted">{formatVND((p.totalSold || p.sold_count || 0) * (p.sale_price || 0))}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
