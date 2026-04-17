import type { CustomerRank } from '../../types';

interface RankBadgeProps {
  rank: CustomerRank;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

const rankStyles: Record<CustomerRank, string> = {
  'Kim cương': 'bg-rank-diamond/20 text-rank-diamond border border-rank-diamond/50 shadow-[0_0_8px_#67E8F930]',
  'Vàng':      'bg-rank-gold/20 text-rank-gold border border-rank-gold/50',
  'Bạc':       'bg-rank-silver/20 text-rank-silver border border-rank-silver/50',
  'Đồng':      'bg-rank-bronze/20 text-rank-bronze border border-rank-bronze/50',
};

const rankIcons: Record<CustomerRank, string> = {
  'Kim cương': '💎', 'Vàng': '👑', 'Bạc': '🥈', 'Đồng': '🥉',
};

const sizeMap = {
  sm: 'text-[10px] px-2 py-0.5 rounded-full',
  md: 'text-xs px-2.5 py-0.5 rounded-full',
  lg: 'text-sm px-3.5 py-1.5 rounded-lg',
};

export default function RankBadge({ rank, size = 'md', showIcon = true }: RankBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 font-bold ${sizeMap[size]} ${rankStyles[rank]}`}>
      {showIcon && <span>{rankIcons[rank]}</span>}
      {rank}
    </span>
  );
}
