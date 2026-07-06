'use client';

import { useSignalFeed } from '@/hooks/useSignalFeed';
import { SignalCard } from '@/components/room/SignalCard';

export default function FeedPage() {
  const { signals, loading } = useSignalFeed();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#E8EAF0]">Live Signal Feed</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">Real-time Midas AI trading signals</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${loading ? 'bg-amber-400' : signals.length > 0 ? 'bg-emerald-400' : 'bg-gray-600'}`} />
          <span className="text-xs text-[#6B7280] font-mono">
            {loading ? 'Connecting...' : `${signals.length} signals`}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="bg-[#111318] rounded-lg border border-[#1E2330] p-4 animate-pulse">
              <div className="h-4 bg-[#1E2330] rounded w-1/4 mb-3" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-3 bg-[#1E2330] rounded" />
                <div className="h-3 bg-[#1E2330] rounded" />
              </div>
            </div>
          ))
        ) : signals.length === 0 ? (
          <div className="text-center py-12 bg-[#111318] rounded-lg border border-[#1E2330]">
            <p className="text-[#6B7280] text-sm">No signals published yet</p>
            <p className="text-[#6B7280] text-xs mt-1">Waiting for the next Midas signal...</p>
          </div>
        ) : (
          signals.map((s) => (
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
          ))
        )}
      </div>
    </div>
  );
}