'use client';

interface SignalFeedProps {
  signals: Array<{
    id: string;
    asset: string;
    direction: string;
    confidence: string;
    entry_zone_low?: number;
    entry_zone_high?: number;
    published_at: string;
  }>;
}

export function SignalFeed({ signals }: SignalFeedProps) {
  return (
    <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4 h-full">
      <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">Signal Feed</h3>
      <div className="space-y-1.5 max-h-[400px] overflow-y-auto scrollbar-thin">
        {signals.length === 0 ? (
          <p className="text-xs text-[#6B7280] italic">Waiting for signals...</p>
        ) : (
          signals.map((s) => {
            const isLong = s.direction === 'LONG';
            const confidenceColors: Record<string, string> = { A: 'bg-emerald-500/20 text-emerald-400', B: 'text-[#C9A84C]', C: 'text-[#6B7280]' };
            return (
              <div key={s.id} className="flex items-center justify-between p-2 rounded hover:bg-[#0A0C10] transition-colors cursor-default font-mono text-xs">
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${isLong ? 'bg-emerald-400' : 'bg-red-400'}`} />
                  <span className="text-[#E8EAF0] font-semibold">{s.asset}</span>
                  <span className={isLong ? 'text-emerald-400' : 'text-red-400'}>{s.direction}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={confidenceColors[s.confidence] || 'text-[#6B7280]'}>{s.confidence}</span>
                  <span className="text-[#6B7280]">{new Date(s.published_at).toLocaleTimeString()}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}