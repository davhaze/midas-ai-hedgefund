'use client';

import { AgentCard } from '@/components/dashboard/AgentCard';

const AGENTS = [
  { name: 'AI Data & Alpha Analyst', role: 'Data Enrichment', icon: '📊', status: 'idle' as const },
  { name: 'AI Managing Partner (CEO)', role: 'Risk Mandate & Strategy', icon: '👑', status: 'idle' as const },
  { name: 'AI Chief Investment Officer', role: 'Quantitative Thesis', icon: '📈', status: 'idle' as const },
  { name: 'AI PM — Cripto', role: 'Digital Assets Sub-Fund', icon: '₿', status: 'idle' as const },
  { name: 'AI PM — Forex', role: 'Currency Pair Sub-Fund', icon: '💱', status: 'idle' as const },
  { name: 'AI PM — Indices', role: 'Index Futures Sub-Fund', icon: '📉', status: 'idle' as const },
  { name: 'AI RiskSentinel', role: 'Risk Guardian & HMAC Signing', icon: '🛡️', status: 'idle' as const },
  { name: 'AI Execution Trader', role: 'Broker Routing & Order Execution', icon: '⚡', status: 'idle' as const },
];

export default function AgentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#E8EAF0]">Agent Network</h1>
        <p className="text-xs text-[#6B7280] mt-0.5">8-agent hierarchical pipeline — status & last output</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {AGENTS.map((agent) => (
          <AgentCard key={agent.name} {...agent} />
        ))}
      </div>

      <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
        <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">Agent Communication Flow</h3>
        <div className="flex items-center flex-wrap gap-2 text-[10px] font-mono">
          {['Webhook', '📊 Data Analyst', '👑 CEO', '📈 CIO', '💼 PM', '🛡️ RiskSentinel', '⚡ Execution', '📡 Midas Room'].map((node, i) => (
            <span key={node} className="flex items-center gap-1">
              <span className="px-2 py-1 bg-[#0A0C10] rounded border border-[#1E2330] text-[#E8EAF0]">{node}</span>
              {i < 7 && <span className="text-[#6B7280]">→</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}