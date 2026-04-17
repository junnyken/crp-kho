import { useState, useRef, useEffect } from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';

export type DatePreset = 'today' | '7d' | '30d' | 'this_month' | 'last_month' | 'custom';

interface DateRangePickerProps {
  dateFrom: string;
  dateTo: string;
  onChange: (from: string, to: string) => void;
  className?: string;
}

const PRESETS: { key: DatePreset; label: string }[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7d', label: '7 ngày' },
  { key: '30d', label: '30 ngày' },
  { key: 'this_month', label: 'Tháng này' },
  { key: 'last_month', label: 'Tháng trước' },
  { key: 'custom', label: 'Tùy chọn' },
];

function getPresetRange(key: DatePreset): [string, string] {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  const today = fmt(now);

  switch (key) {
    case 'today':
      return [today, today];
    case '7d': {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      return [fmt(d), today];
    }
    case '30d': {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      return [fmt(d), today];
    }
    case 'this_month': {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      return [fmt(d), today];
    }
    case 'last_month': {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0);
      return [fmt(s), fmt(e)];
    }
    default:
      return [today, today];
  }
}

function detectPreset(from: string, to: string): DatePreset {
  for (const p of PRESETS) {
    if (p.key === 'custom') continue;
    const [pf, pt] = getPresetRange(p.key);
    if (pf === from && pt === to) return p.key;
  }
  return 'custom';
}

export default function DateRangePicker({ dateFrom, dateTo, onChange, className = '' }: DateRangePickerProps) {
  const [activePreset, setActivePreset] = useState<DatePreset>(() => detectPreset(dateFrom, dateTo));
  const [showCustom, setShowCustom] = useState(activePreset === 'custom');

  const handlePreset = (key: DatePreset) => {
    setActivePreset(key);
    if (key === 'custom') {
      setShowCustom(true);
      return; // don't change dates until user picks
    }
    setShowCustom(false);
    const [f, t] = getPresetRange(key);
    onChange(f, t);
  };

  const handleCustomFrom = (val: string) => {
    setActivePreset('custom');
    setShowCustom(true);
    onChange(val, dateTo);
  };

  const handleCustomTo = (val: string) => {
    setActivePreset('custom');
    setShowCustom(true);
    onChange(dateFrom, val);
  };

  // Format display label
  const formatLabel = (d: string) => {
    if (!d) return '—';
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {/* Preset buttons */}
      <div className="flex items-center bg-white border border-gray-200 rounded-xl p-0.5 shadow-sm overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {PRESETS.map(p => (
          <button
            key={p.key}
            onClick={() => handlePreset(p.key)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              activePreset === p.key
                ? 'bg-primary text-black shadow-sm'
                : 'text-text-muted hover:text-text-main'
            }`}
          >
            {p.key === 'custom' && <CalendarDays size={11} className="inline mr-1 -mt-0.5" />}
            {p.label}
          </button>
        ))}
      </div>

      {/* Custom date inputs */}
      {showCustom && (
        <div className="flex items-center gap-1.5 animate-fade-in">
          <input
            type="date"
            value={dateFrom}
            onChange={e => handleCustomFrom(e.target.value)}
            className="bg-white border border-gray-200 text-text-main text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all cursor-pointer shadow-sm"
          />
          <span className="text-text-muted text-xs font-medium">→</span>
          <input
            type="date"
            value={dateTo}
            onChange={e => handleCustomTo(e.target.value)}
            className="bg-white border border-gray-200 text-text-main text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all cursor-pointer shadow-sm"
          />
        </div>
      )}

      {/* Current range indicator */}
      {!showCustom && (
        <span className="text-[10px] text-text-muted font-medium hidden sm:inline-flex items-center gap-1">
          📅 {formatLabel(dateFrom)} — {formatLabel(dateTo)}
        </span>
      )}
    </div>
  );
}

// Export helper for pages that need initial dates
export { getPresetRange };
