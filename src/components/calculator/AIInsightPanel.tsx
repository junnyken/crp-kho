// ═══════════════════════════════════════════════════════════
// StockMate Pro — AI Insight Panel (Gemini)
// ═══════════════════════════════════════════════════════════

import { useState, useRef, useCallback } from 'react';
import { Sparkles, RefreshCw, CheckCircle2, AlertTriangle, XCircle, Loader2 } from 'lucide-react';
import { analyzePricing, PricingAnalysisInput, PricingAnalysisResult } from '../../services/ai.service';
import { formatVND } from '../../utils/profitCalculator';

interface Props {
  calcData: PricingAnalysisInput;
  onApplyPrice?: (price: number) => void;
}

function hashData(d: PricingAnalysisInput): string {
  return JSON.stringify([d.costPrice, d.salePrice, d.channel, d.adsRate, d.margin, d.returnRate, d.packagingCost]);
}

type PanelState = 'idle' | 'loading' | 'success' | 'error';

export default function AIInsightPanel({ calcData, onApplyPrice }: Props) {
  const [state, setState] = useState<PanelState>('idle');
  const [result, setResult] = useState<PricingAnalysisResult | null>(null);
  const [timestamp, setTimestamp] = useState<Date | null>(null);
  const [cooldown, setCooldown] = useState(false);
  const lastHash = useRef('');

  const analyze = useCallback(async () => {
    const currentHash = hashData(calcData);

    // Reuse cached result if inputs unchanged
    if (currentHash === lastHash.current && result) {
      return;
    }

    setState('loading');
    setCooldown(true);
    setTimeout(() => setCooldown(false), 3000);

    try {
      const res = await analyzePricing(calcData);
      setResult(res);
      setTimestamp(new Date());
      lastHash.current = currentHash;
      setState('success');
    } catch {
      setState('error');
    }
  }, [calcData, result]);

  const timeAgo = timestamp
    ? (() => {
        const diff = Math.floor((Date.now() - timestamp.getTime()) / 1000);
        if (diff < 60) return 'vừa xong';
        if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
        return `${Math.floor(diff / 3600)} giờ trước`;
      })()
    : '';

  // ─── IDLE ───
  if (state === 'idle') {
    return (
      <button
        onClick={analyze}
        disabled={cooldown}
        className="w-full p-4 bg-[#1C2128] border border-primary/30 rounded-xl text-center hover:bg-[#1C2128]/80 hover:border-primary/50 transition-all cursor-pointer group disabled:opacity-50"
      >
        <div className="flex items-center justify-center gap-2">
          <Sparkles size={16} className="text-primary group-hover:animate-pulse" />
          <span className="text-sm font-bold text-text-main">✨ Phân tích sâu bằng Gemini AI</span>
        </div>
        <p className="text-[10px] text-text-muted mt-1">Nhận gợi ý tối ưu giá dựa trên AI</p>
      </button>
    );
  }

  // ─── LOADING ───
  if (state === 'loading') {
    return (
      <div className="p-5 bg-[#1C2128] border border-primary/30 rounded-xl">
        <div className="flex items-center gap-3">
          <Loader2 size={18} className="text-primary animate-spin" />
          <div>
            <p className="text-sm font-semibold text-text-main">Gemini đang phân tích<span className="animate-pulse">...</span></p>
            <p className="text-[10px] text-text-muted mt-0.5">Thường mất 1-3 giây</p>
          </div>
        </div>
        {/* Shimmer placeholders */}
        <div className="mt-4 space-y-2">
          <div className="h-3 bg-border-muted/30 rounded-full w-3/4 animate-pulse" />
          <div className="h-3 bg-border-muted/30 rounded-full w-1/2 animate-pulse" />
          <div className="h-3 bg-border-muted/30 rounded-full w-2/3 animate-pulse" />
        </div>
      </div>
    );
  }

  // ─── ERROR ───
  if (state === 'error') {
    return (
      <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl text-center space-y-2">
        <p className="text-sm text-red-400 font-semibold">⚠️ Không thể kết nối AI</p>
        <button onClick={analyze} disabled={cooldown} className="px-3 py-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-lg hover:bg-primary/10 transition-colors cursor-pointer disabled:opacity-50">
          Thử lại
        </button>
      </div>
    );
  }

  // ─── SUCCESS ───
  if (!result) return null;

  const borderColor = result.status === 'good' ? 'border-green-500/30' : result.status === 'danger' ? 'border-red-500/30' : 'border-amber-500/30';
  const bgColor = result.status === 'good' ? 'bg-green-900/10' : result.status === 'danger' ? 'bg-red-900/10' : 'bg-amber-900/10';
  const statusBadge = result.status === 'good'
    ? { text: '✅ Tốt', cls: 'bg-green-500/20 text-green-400' }
    : result.status === 'danger'
    ? { text: '❌ Rủi ro', cls: 'bg-red-500/20 text-red-400' }
    : { text: '⚠️ Cần xem xét', cls: 'bg-amber-500/20 text-amber-400' };

  return (
    <div className={`p-4 ${bgColor} border ${borderColor} rounded-xl space-y-3`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-primary" />
          <span className="text-xs font-bold text-text-main">Phân tích Gemini AI</span>
          <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${statusBadge.cls}`}>{statusBadge.text}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-text-muted">{timeAgo}</span>
          <button onClick={analyze} disabled={cooldown} className="p-1 text-text-muted hover:text-primary transition-colors cursor-pointer disabled:opacity-50" title="Phân tích lại">
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {/* Summary */}
      <p className="text-sm font-bold text-text-main">{result.summary}</p>

      {/* Insights */}
      {result.insights.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">📊 Nhận xét</p>
          <ul className="space-y-1">
            {result.insights.map((ins, i) => (
              <li key={i} className="text-xs text-text-muted flex items-start gap-1.5">
                <span className="text-text-muted/50 mt-0.5">•</span> {ins}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Suggestions */}
      {result.suggestions.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold text-primary uppercase tracking-wider mb-1.5">💡 Gợi ý tối ưu</p>
          <ul className="space-y-1">
            {result.suggestions.map((s, i) => (
              <li key={i} className="text-xs text-text-muted flex items-start gap-1.5">
                <span className="text-primary mt-0.5">→</span> {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Optimal price */}
      {result.optimal_price && result.optimal_price > 0 && (
        <div className="flex items-center justify-between p-2.5 bg-bg-app/50 rounded-lg">
          <div>
            <p className="text-[10px] text-text-muted">Giá bán tối ưu đề xuất</p>
            <p className="text-sm font-bold text-primary">
              {formatVND(result.optimal_price)}
              {result.optimal_margin_pct && <span className="text-xs text-text-muted ml-1">(margin {result.optimal_margin_pct}%)</span>}
            </p>
          </div>
          {onApplyPrice && (
            <button
              onClick={() => onApplyPrice(result.optimal_price!)}
              className="px-3 py-1.5 text-[10px] font-bold text-black bg-primary rounded-lg hover:bg-primary/90 transition-colors cursor-pointer"
            >
              Áp dụng giá này
            </button>
          )}
        </div>
      )}

      {/* Footer */}
      <p className="text-[9px] text-text-muted/40 text-right">⚡ Powered by Gemini AI</p>
    </div>
  );
}
