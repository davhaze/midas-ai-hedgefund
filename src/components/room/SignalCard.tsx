'use client';

interface SignalCardProps {
  asset: string;
  direction: string;
  entryZoneLow: number;
  entryZoneHigh: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  confidence: string;
  analysisSummary?: string;
  publishedAt: string;
}

export function SignalCard({
  asset,
  direction,
  entryZoneLow,
  entryZoneHigh,
  stopLoss,
  takeProfit1,
  takeProfit2,
  confidence,
  analysisSummary,
  publishedAt,
}: SignalCardProps) {
  const isLong = direction === 'LONG';
  const confidenceColors: Record<string, string> = {
    A: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    B: 'bg-[#C9A84C]/10 text-[#C9A84C] border-[#C9A84C]/20',
    C: 'bg-gray-800 text-gray-400 border-gray-700',
  };

  return (
    <div className={`bg-[#111318] rounded-lg border ${isLong ? 'border-emerald-500/20' : 'border-red-500/20'} p-4 transition-all hover:border-opacity-50`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${isLong ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
            {direction}
          </span>
          <span className="text-base font-bold text-[#E8EAF0] font-mono">{asset}</span>
        </div>
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${confidenceColors[confidence]}`}>
          {confidence}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <div>
          <p className="text-[10px] text-[#6B7280]">Entry Zone</p>
          <p className="text-sm font-mono text-[#E8EAF0]">{entryZoneLow.toFixed(2)} — {entryZoneHigh.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-[10px] text-[#6B7280]">Stop Loss</p>
          <p className="text-sm font-mono text-red-400">{stopLoss.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-[10px] text-[#6B7280]">Take Profit 1</p>
          <p className="text-sm font-mono text-emerald-400">{takeProfit1.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-[10px] text-[#6B7280]">Take Profit 2</p>
          <p className="text-sm font-mono text-emerald-400">{takeProfit2.toFixed(2)}</p>
        </div>
      </div>

      {analysisSummary && (
        <p className="text-xs text-[#6B7280] mb-2">{analysisSummary}</p>
      )}

      <p className="text-[10px] text-[#6B7280] font-mono">
        {new Date(publishedAt).toLocaleString()}
      </p>
    </div>
  );
}