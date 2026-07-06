'use client';

interface AgentCardProps {
  name: string;
  role: string;
  status: 'idle' | 'processing' | 'approved' | 'rejected' | 'error';
  lastOutput?: string;
  lastError?: string;
  icon?: string;
}

const STATUS_STYLES: Record<string, string> = {
  idle: 'border-gray-800',
  processing: 'border-amber-500/50 animate-pulse',
  approved: 'border-emerald-500/50',
  rejected: 'border-red-500/50',
  error: 'border-red-500',
};

const STATUS_DOTS: Record<string, string> = {
  idle: 'bg-gray-600',
  processing: 'bg-amber-400',
  approved: 'bg-emerald-400',
  rejected: 'bg-red-400',
  error: 'bg-red-500',
};

export function AgentCard({ name, role, status, lastOutput, lastError, icon = '🤖' }: AgentCardProps) {
  return (
    <div className={`bg-[#111318] rounded-lg border ${STATUS_STYLES[status]} p-4 transition-all duration-300`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{icon}</span>
          <div>
            <h3 className="text-sm font-semibold text-[#E8EAF0]">{name}</h3>
            <p className="text-xs text-[#6B7280]">{role}</p>
          </div>
        </div>
        <span className={`w-2.5 h-2.5 rounded-full ${STATUS_DOTS[status]} shadow-lg ${status === 'processing' ? 'animate-ping' : ''}`} />
      </div>
      {lastOutput && (
        <pre className="mt-2 p-2 bg-[#0A0C10] rounded text-[10px] text-[#6B7280] font-mono overflow-x-auto max-h-20">
          {lastOutput.slice(0, 200)}{lastOutput.length > 200 ? '...' : ''}
        </pre>
      )}
      {lastError && (
        <p className="mt-2 text-xs text-red-400 font-mono">{lastError.slice(0, 100)}</p>
      )}
    </div>
  );
}