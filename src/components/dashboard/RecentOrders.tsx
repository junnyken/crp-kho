import { Clock } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';
import { formatVND, shortId, formatDate } from '../../utils/format';
import type { Order } from '../../types';

interface Props { orders: Order[]; loading?: boolean; }

export default function RecentOrders({ orders, loading }: Props) {
  if (loading) {
    return (
      <div className="card h-full">
        <div className="h-3 skeleton w-32 mb-4" />
        {[1,2,3,4,5].map(i => <div key={i} className="h-12 skeleton mb-2 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="card h-full">
      <h3 className="text-sm font-semibold text-text-main mb-3 flex items-center gap-2">
        <Clock size={14} className="text-info" /> Đơn hàng gần đây
      </h3>
      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border-muted/50">
              <th className="text-left py-2 font-semibold text-text-muted">Mã đơn</th>
              <th className="text-left py-2 font-semibold text-text-muted">Khách hàng</th>
              <th className="text-right py-2 font-semibold text-text-muted">Tổng tiền</th>
              <th className="text-center py-2 font-semibold text-text-muted">Trạng thái</th>
              <th className="text-right py-2 font-semibold text-text-muted hidden sm:table-cell">Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(o => (
              <tr key={o.id} className="border-b border-border-muted/30 hover:bg-bg-app/50 transition-colors cursor-pointer">
                <td className="py-2.5 font-mono text-primary font-bold">{shortId(o.id)}</td>
                <td className="py-2.5 font-medium text-text-main">{o.customers?.full_name || 'Khách lẻ'}</td>
                <td className="py-2.5 text-right font-bold text-text-main">{formatVND(o.total_amount)}</td>
                <td className="py-2.5 text-center"><StatusBadge status={o.status} type="order" /></td>
                <td className="py-2.5 text-right text-text-muted hidden sm:table-cell">{formatDate(o.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
