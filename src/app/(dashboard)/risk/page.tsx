'use client';

import { RiskMeter } from '@/components/dashboard/RiskMeter';

export default function RiskPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#E8EAF0]">Risk Monitor</h1>
        <p className="text-xs text-[#6B7280] mt-0.5">Value-at-Risk, drawdown tracking & circuit breaker status</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <RiskMeter currentVar={12500} varLimit={50000} currentDrawdown={3200} maxDrawdown={150000} />
        <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
          <h4 className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-4">Circuit Breaker</h4>
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse-glow" />
            <div>
              <p className="text-sm font-semibold text-[#E8EAF0]">Closed</p>
              <p className="text-[10px] text-[#6B7280]">Drawdown within limits</p>
            </div>
          </div>
          <div className="mt-4 p-3 bg-[#0A0C10] rounded space-y-2">
            {[
              { label: '24h Drawdown', value: '$3,200', limit: '$150,000', color: '#00D4AA' },
              { label: 'VaR (99% CI)', value: '$12,500', limit: '$50,000', color: '#00D4AA' },
              { label: 'Open Positions', value: '2', limit: '10', color: '#00D4AA' },
              { label: 'Leverage Ratio', value: '1.5x', limit: '3.0x', color: '#00D4AA' },
            ].map((m) => (
              <div key={m.label} className="flex justify-between text-[10px]">
                <span className="text-[#6B7280]">{m.label}</span>
                <span className="font-mono" style={{ color: m.color }}>{m.value} / {m.limit}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4 lg:col-span-2">
          <h4 className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-4">Risk Checks (Last 10)</h4>
          <div className="space-y-1.5 max-h-64 overflow-y-auto scrollbar-thin">
            {[
              { id: 'tx-001', asset: 'BTCUSDT', status: 'APPROVED', var: 4800, time: '2m ago' },
              { id: 'tx-002', asset: 'EUR/USD', status: 'REJECTED', var: 52000, time: '5m ago', reason: 'VaR exceeds limit' },
              { id: 'tx-003', asset: 'ETHUSDT', status: 'APPROVED', var: 3200, time: '15m ago' },
              { id: 'tx-004', asset: 'SPX', status: 'REJECTED', var: 18000, time: '1h ago', reason: 'VIX > 30' },
            ].map((c) => (
              <div key={c.id} className="flex items-center justify-between p-2 bg-[#0A0C10] rounded text-[10px] font-mono">
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${c.status === 'APPROVED' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                  <span className="text-[#6B7280]">{c.asset}</span>
                  <span className={c.status === 'APPROVED' ? 'text-emerald-400' : 'text-red-400'}>{c.status}</span>
                </div>
                <div className="flex items-center gap-3 text-[#6B7280]">
                  <span>VaR: ${c.var.toLocaleString()}</span>
                  {c.reason && <span className="text-red-400/70">{c.reason}</span>}
                  <span>{c.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}