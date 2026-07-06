'use client';

import { SignalCard } from './SignalCard';

interface Signal {
  id: string;
  asset: string;
  direction: 'LONG' | 'SHORT';
  entry_zone_low: number;
  entry_zone_high: number;
  stop_loss: number;
  take_profit_1: number;
  take_profit_2: number;
  confidence: 'A' | 'B' | 'C';
  analysis_summary?: string;
  published_at: string;
}

interface SignalHistoryProps {
  signals: Signal[];
  loading: boolean;
}

export function SignalHistory({ signals, loading }: SignalHistoryProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-[#111318] rounded-lg border border-[#1E2330] p-4 animate-pulse">
            <div className="h-4 bg-[#1E2330] rounded w-1/3 mb-3" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-3 bg-[#1E2330] rounded" />
              <div className="h-3 bg-[#1E2330] rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (signals.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-[#6B7280] text-sm">No signals published yet</p>
        <p className="text-[#6B7280] text-xs mt-1">Signals will appear here once the pipeline processes them</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {signals.map((s) => (
        <SignalCard
          key={s.id}
          asset={s.asset}
          direction={s.direction}
          entryZoneLow={s.entry_zone_low}
          entryZoneHigh={s.entry_zone_high}
          stopLoss={s.stop_loss}
          takeProfit1={s.take_profit_1}
          takeProfit2={s.take_profit_2}
          confidence={s.confidence}
          analysisSummary={s.analysis_summary}
          publishedAt={s.published_at}
        />
      ))}
    </div>
  );
}