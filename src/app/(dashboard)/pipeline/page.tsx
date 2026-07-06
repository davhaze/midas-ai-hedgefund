'use client';

import { usePipelineRealtime } from '@/hooks/usePipelineRealtime';
import { PipelineStatusBar } from '@/components/dashboard/PipelineStatusBar';
import { SignalFeed } from '@/components/dashboard/SignalFeed';
import { RiskMeter } from '@/components/dashboard/RiskMeter';
import { PLTicker } from '@/components/dashboard/PLTicker';

export default function PipelinePage() {
  const { pipelines, latestSignal } = usePipelineRealtime();
  const latestStages = latestSignal?.stages || [];
  const isProcessing = latestStages.some(s => s.status === 'processing');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#E8EAF0]">Pipeline Monitor</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">Real-time agent status & signal flow</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
          <span className="text-xs text-[#6B7280] font-mono">
            {isProcessing ? 'Processing' : 'Idle'}
          </span>
        </div>
      </div>

      {latestSignal && <PLTicker pnl={latestSignal.status === 'approved' ? 1500 : -200} />}

      <PipelineStatusBar stages={latestStages} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
            <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">Transaction Log</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin">
              {pipelines.length === 0 ? (
                <p className="text-xs text-[#6B7280] italic">No transactions yet. Waiting for signal...</p>
              ) : (
                pipelines.map((p) => (
                  <div key={p.transactionId} className="flex items-center justify-between p-2 bg-[#0A0C10] rounded text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full ${p.status === 'executed' ? 'bg-emerald-400' : p.status === 'rejected' ? 'bg-red-400' : 'bg-amber-400'}`} />
                      <span className="text-[#6B7280]">{p.transactionId.slice(0, 8)}...</span>
                      <span className={p.status === 'executed' ? 'text-emerald-400' : p.status === 'rejected' ? 'text-red-400' : 'text-amber-400'}>
                        {p.status}
                      </span>
                    </div>
                    <span className="text-[#6B7280]">{p.totalTimeMs}ms</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div>
          <SignalFeed signals={[]} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <RiskMeter
          currentVar={12500}
          varLimit={50000}
          currentDrawdown={3200}
          maxDrawdown={150000}
        />
        <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
          <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">System Health</h3>
          <div className="space-y-2">
            {[
              { label: 'API Latency', value: '142ms', status: 'ok' },
              { label: 'Uptime', value: '99.8%', status: 'ok' },
              { label: 'Active Signals', value: pipelines.length.toString(), status: 'ok' },
              { label: 'Reject Rate', value: '0%', status: 'ok' },
            ].map((m) => (
              <div key={m.label} className="flex items-center justify-between p-2 bg-[#0A0C10] rounded text-xs">
                <span className="text-[#6B7280]">{m.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[#E8EAF0] font-mono font-semibold">{m.value}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}