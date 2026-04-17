interface StatusBadgeProps {
  status: string;
  type?: 'order' | 'payment' | 'stock';
}

const orderStyles: Record<string, string> = {
  'Hoàn thành': 'bg-success/15 text-success border border-success/30',
  'Đang xử lý': 'bg-warning/15 text-warning border border-warning/30',
  'Đã huỷ':     'bg-danger/15 text-danger border border-danger/30',
};

const paymentStyles: Record<string, string> = {
  'Đã thanh toán':       'bg-success/15 text-success border border-success/30',
  'Thanh toán một phần': 'bg-warning/15 text-warning border border-warning/30',
  'Chưa thanh toán':     'bg-danger/15 text-danger border border-danger/30',
};

const stockStyles: Record<string, string> = {
  low:    'bg-danger/15 text-danger border border-danger/30',
  normal: 'bg-success/15 text-success border border-success/30',
};

export default function StatusBadge({ status, type = 'order' }: StatusBadgeProps) {
  let style = 'bg-border-muted/30 text-text-muted border border-border-muted';

  if (type === 'order')   style = orderStyles[status] || style;
  if (type === 'payment') style = paymentStyles[status] || style;
  if (type === 'stock')   style = stockStyles[status] || style;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${style}`}>
      {type === 'stock' && status === 'low' ? '⚠ Sắp hết' : status}
    </span>
  );
}
