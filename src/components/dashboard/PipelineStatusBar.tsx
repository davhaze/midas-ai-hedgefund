'use client';

import { type PipelineStage } from '@/hooks/usePipelineRealtime';

const STAGE_COLORS: Record<string, string> = {
  pending: 'bg-gray-800 text-gray-400',
  processing: 'bg-amber-900/50 text-amber-400 border-amber-500/30',
  approved: 'bg-emerald-900/30 text-emerald-400 border-emerald-500/30',
  rejected: 'bg-red-900/30 text-red-400 border-red-500/30',
  error: 'bg-red-900/50 text-red-400 border-red-500/50',
  skipped: 'bg-gray-800/50 text-gray-500',
};

const STAGE_LABELS = [
  { name: 'Data Analyst', icon: '📊' },
  { name: 'CEO', icon: '👑' },
  { name: 'CIO', icon: '📈' },
  { name: 'PM', icon: '💼' },
  { name: 'RiskSentinel', icon: '🛡️' },
  { name: 'Execution', icon: '⚡' },
  { name: 'Midas Room', icon: '📡' },
];

export function PipelineStatusBar({ stages }: { stages: PipelineStage[] }) {
  return (
    <div className="flex items-center gap-1.5 p-3 bg-[#111318] rounded-lg border border-[#1E2330]">
      {STAGE_LABELS.map((label, i) => {
        const stage = stages[i];
        const status = stage?.status || 'pending';
        const color = STAGE_COLORS[status] || STAGE_COLORS.pending;
        const isActive = status === 'processing';

        return (
          <div key={label.name} className="flex items-center gap-1.5">
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-all duration-300 ${color} ${isActive ? 'animate-pulse shadow-lg shadow-amber-500/10' : ''}`}>
              <span>{label.icon}</span>
              <span className="hidden sm:inline">{label.name}</span>
              <span className="sm:hidden">{label.name.slice(0, 3)}</span>
              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />}
            </div>
            {i < STAGE_LABELS.length - 1 && (
              <div className={`w-3 h-px ${status === 'approved' || status === 'rejected' ? 'bg-emerald-500/50' : 'bg-gray-700'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}