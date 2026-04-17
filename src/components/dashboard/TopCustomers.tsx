import { Crown } from 'lucide-react';
import RankBadge from '../ui/RankBadge';
import { formatVND } from '../../utils/format';
import type { Customer } from '../../types';

interface Props { customers: Customer[]; loading?: boolean; }

export default function TopCustomers({ customers, loading }: Props) {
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
        <Crown size={14} className="text-rank-gold" /> Top Khách hàng
      </h3>
      <div className="space-y-1.5">
        {customers.map((c, i) => (
          <div key={c.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-bg-app/40 border border-border-muted/40 hover:border-primary/30 transition-colors cursor-pointer group">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
              i === 0 ? 'bg-primary text-black' : i === 1 ? 'bg-rank-gold/30 text-rank-gold' : i === 2 ? 'bg-rank-silver/30 text-rank-silver' : 'bg-border-muted text-text-muted'
            }`}>{i + 1}</span>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
              c.rank === 'Kim cương' ? 'bg-rank-diamond/20 text-rank-diamond' :
              c.rank === 'Vàng' ? 'bg-rank-gold/20 text-rank-gold' :
              'bg-border-muted text-text-muted'
            }`}>{c.full_name.charAt(0)}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-text-main truncate group-hover:text-primary transition-colors">{c.full_name}</p>
              <p className="text-[10px] text-text-muted">{formatVND(c.total_spent)}</p>
            </div>
            <RankBadge rank={c.rank} />
          </div>
        ))}
      </div>
    </div>
  );
}
