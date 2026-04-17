import { formatVND } from '../../utils/format';

export default function VNDFormat({ amount, className = '' }: { amount: number; className?: string }) {
  return <span className={className}>{formatVND(amount)}</span>;
}
