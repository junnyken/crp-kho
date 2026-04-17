/** Format number as VND currency string */
export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' ₫';
}

/** Format ISO date to Vietnamese format */
export function formatDate(date: string): string {
  const d = new Date(date);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/** Format date short (no time) */
export function formatDateShort(date: string): string {
  return new Date(date).toLocaleDateString('vi-VN');
}

/** Truncate order ID for display */
export function shortId(id: string): string {
  return '#' + id.substring(0, 8).toUpperCase();
}

/** Vietnamese number abbreviation */
export function formatCompact(n: number): string {
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + 'T';
  if (n >= 1_000_000)     return (n / 1_000_000).toFixed(1) + 'Tr';
  if (n >= 1_000)         return (n / 1_000).toFixed(0) + 'K';
  return n.toString();
}

/** Relative time in Vietnamese */
export function relativeTime(dateStr: string): string {
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} ngày trước`;
  return formatDateShort(dateStr);
}

/** Sales channel icon */
export function channelIcon(ch: string): string {
  const map: Record<string, string> = {
    'Facebook': '📘', 'Zalo': '💬', 'Website': '🌐', 'Trực tiếp': '🏪',
  };
  return map[ch] || '📦';
}
