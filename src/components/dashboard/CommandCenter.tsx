'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

type AgentStatus = 'idle' | 'processing' | 'approved' | 'rejected' | 'error';

interface AgentState {
  name: string;
  role: string;
  status: AgentStatus;
  lastAction: string;
  floor: number;
  emoji: string;
  accent: string;
}

const FLOORS = [
  {
    id: 4,
    label: 'RISK & EXECUTION',
    sublabel: 'Seguridad · Firmas · Brokers',
    color: '#E53E3E',
    agents: [
      { name: 'RiskSentinel', role: 'Risk Guardian', emoji: '🛡️', accent: '#E53E3E' },
      { name: 'Execution Trader', role: 'Order Router', emoji: '⚡', accent: '#FF8C00' },
    ],
  },
  {
    id: 3,
    label: 'TRADING FLOOR',
    sublabel: 'Portfolio Managers · MIDAS Radar',
    color: '#C9A84C',
    agents: [
      { name: 'PM Crypto', role: 'Digital Assets', emoji: '₿', accent: '#F7931A' },
      { name: 'PM Forex', role: 'Currency Pairs', emoji: '💱', accent: '#00D4AA' },
      { name: 'PM Indices', role: 'Index Futures', emoji: '📈', accent: '#4F46E5' },
    ],
  },
  {
    id: 2,
    label: 'INVESTMENT COMMITTEE',
    sublabel: 'Estrategia · Tesis · Mandato',
    color: '#00D4AA',
    agents: [
      { name: 'CIO', role: 'Chief Investment Officer', emoji: '🧠', accent: '#00D4AA' },
      { name: 'CEO', role: 'Managing Partner', emoji: '👑', accent: '#C9A84C' },
    ],
  },
  {
    id: 1,
    label: 'DATA & RESEARCH',
    sublabel: 'Alpha Factors · Señales · Mercado',
    color: '#4F46E5',
    agents: [
      { name: 'Data Analyst', role: 'Data & Alpha Analyst', emoji: '🔬', accent: '#4F46E5' },
    ],
  },
];

const ALL_AGENTS: AgentState[] = FLOORS.flatMap((f) =>
  f.agents.map((a) => ({
    name: a.name,
    role: a.role,
    status: 'idle' as AgentStatus,
    lastAction: 'Waiting...',
    floor: f.id,
    emoji: a.emoji,
    accent: a.accent,
  }))
);

function AgentCharacter({
  agent,
  isConnected,
}: {
  agent: AgentState;
  isConnected: boolean;
}) {
  const statusColors: Record<AgentStatus, string> = {
    idle: '#6B7280',
    processing: '#C9A84C',
    approved: '#00D4AA',
    rejected: '#E53E3E',
    error: '#E53E3E',
  };

  const glowColors: Record<AgentStatus, string> = {
    idle: 'rgba(107,114,128,0)',
    processing: 'rgba(201,168,76,0.5)',
    approved: 'rgba(0,212,170,0.5)',
    rejected: 'rgba(229,62,62,0.5)',
    error: 'rgba(229,62,62,0.5)',
  };

  return (
    <div className="flex flex-col items-center gap-1.5 group">
      {/* Character */}
      <div
        className="relative w-14 h-14 rounded-xl flex items-center justify-center text-2xl 
          transition-all duration-500 cursor-pointer border-2"
        style={{
          borderColor: statusColors[agent.status],
          backgroundColor: `${agent.accent}15`,
          boxShadow: `0 0 20px ${glowColors[agent.status]}`,
        }}
      >
        <span className={`${agent.status === 'processing' ? 'animate-bounce' : ''}`}>
          {agent.emoji}
        </span>
        {/* Status dot */}
        <span
          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#111318]"
          style={{ backgroundColor: statusColors[agent.status] }}
        />
      </div>

      {/* Name */}
      <span className="text-[10px] font-semibold text-[#E8EAF0] text-center leading-tight">
        {agent.name}
      </span>
      <span className="text-[8px] text-[#6B7280] text-center leading-tight max-w-[80px]">
        {agent.role}
      </span>

      {/* Status bar */}
      {agent.status === 'processing' && (
        <div className="w-12 h-1 bg-[#1E2330] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full animate-pulse"
            style={{ backgroundColor: agent.accent, width: '60%' }}
          />
        </div>
      )}

      {/* Last action tooltip */}
      <div
        className="absolute -bottom-1 left-1/2 -translate-x-1/2 translate-y-full 
          bg-[#1E2330] text-[10px] text-[#E8EAF0] px-2 py-1 rounded 
          opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10
          border border-[#333] shadow-lg"
      >
        {agent.lastAction}
      </div>
    </div>
  );
}

function ConnectionLine({ from, to }: { from: { x: number; y: number }; to: { x: number; y: number } }) {
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke="#1E2330"
        strokeWidth="2"
        strokeDasharray="4 4"
      >
        <animate
          attributeName="stroke-dashoffset"
          from="0"
          to="8"
          dur="1s"
          repeatCount="indefinite"
        />
      </line>
    </svg>
  );
}

interface RadarPing {
  id: string;
  asset: string;
  direction: 'LONG' | 'SHORT';
  confidence: number;
  x: number;
  y: number;
  timestamp: string;
}

function MidasRadar() {
  const [pings, setPings] = useState<RadarPing[]>([]);
  const [recentSignals, setRecentSignals] = useState<RadarPing[]>([]);

  useEffect(() => {
    // Fetch recent MIDAS signals from Supabase
    const fetchSignals = async () => {
      const { data } = await supabase
        .from('midas_signals')
        .select('id, asset, direction, confidence_score, created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      if (data) {
        const mapped: RadarPing[] = data.map((s, i) => ({
          id: s.id,
          asset: s.asset || 'N/A',
          direction: (s.direction as 'LONG' | 'SHORT') || 'LONG',
          confidence: s.confidence_score || 0.5,
          x: 10 + (i * 8) % 80,
          y: 20 + (i * 12) % 60,
          timestamp: s.created_at || '',
        }));
        setPings(mapped.slice(0, 5));
        setRecentSignals(mapped);
      }
    };

    fetchSignals();

    // Subscribe to new MIDAS signals in realtime
    const channel = supabase
      .channel('midas-radar')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'midas_signals' },
        (payload) => {
          const s = payload.new as Record<string, unknown>;
          const newPing: RadarPing = {
            id: s.id as string,
            asset: (s.asset as string) || 'N/A',
            direction: (s.direction as 'LONG' | 'SHORT') || 'LONG',
            confidence: (s.confidence_score as number) || 0.5,
            x: Math.random() * 85 + 5,
            y: Math.random() * 65 + 10,
            timestamp: (s.created_at as string) || '',
          };
          setPings((prev) => [newPing, ...prev.slice(0, 4)]);
          setRecentSignals((prev) => [newPing, ...prev.slice(0, 9)]);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <div className="space-y-2">
      {/* Radar screen */}
      <div className="relative w-full h-28 bg-[#0A0C10]/80 rounded-lg border border-[#C9A84C]/30 overflow-hidden">
        {/* Scanner line */}
        <div className="absolute inset-0 origin-center">
          <div className="absolute top-0 left-1/2 w-0.5 h-full bg-gradient-to-b from-transparent via-[#C9A84C]/40 to-transparent animate-spin-slow origin-center" />
        </div>

        {/* Grid */}
        <div className="absolute inset-0 grid grid-cols-4 grid-rows-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="border border-[#C9A84C]/10" />
          ))}
        </div>

        {/* Ping dots from real data */}
        {pings.map((ping) => (
          <div key={ping.id} className="absolute group cursor-pointer"
            style={{ left: `${ping.x}%`, top: `${ping.y}%` }}
          >
            <div
              className="w-2.5 h-2.5 rounded-full animate-ping"
              style={{
                backgroundColor: ping.direction === 'LONG' ? '#00D4AA' : '#E53E3E',
                animationDuration: '1.5s',
              }}
            />
            <div
              className="w-1.5 h-1.5 rounded-full absolute top-0.5 left-0.5"
              style={{
                backgroundColor: ping.direction === 'LONG' ? '#00D4AA' : '#E53E3E',
              }}
            />
            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10">
              <div className="bg-[#1E2330] text-[9px] text-[#E8EAF0] px-2 py-1 rounded border border-[#333] whitespace-nowrap shadow-lg">
                {ping.asset} {ping.direction} {Math.round(ping.confidence * 100)}%
              </div>
            </div>
          </div>
        ))}

        {/* Center label */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-[10px] font-mono text-[#C9A84C]/30 tracking-[0.3em]">MIDAS RADAR</span>
        </div>
      </div>

      {/* Recent signals list */}
      {recentSignals.length > 0 && (
        <div className="space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
          {recentSignals.map((s) => (
            <div key={s.id} className="flex items-center gap-2 px-2 py-1 rounded bg-[#1E2330]/30">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: s.direction === 'LONG' ? '#00D4AA' : '#E53E3E' }}
              />
              <span className="text-[9px] font-mono text-[#E8EAF0]">{s.asset}</span>
              <span
                className="text-[8px] font-bold"
                style={{ color: s.direction === 'LONG' ? '#00D4AA' : '#E53E3E' }}
              >
                {s.direction}
              </span>
              <div className="flex-1 h-1 bg-[#1E2330] rounded-full overflow-hidden max-w-[40px]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${s.confidence * 100}%`,
                    backgroundColor: '#C9A84C',
                  }}
                />
              </div>
              <span className="text-[8px] text-[#6B7280] font-mono">
                {Math.round(s.confidence * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommandCenter() {
  const [agents, setAgents] = useState<AgentState[]>(ALL_AGENTS);
  const [midasSignal, setMidasSignal] = useState<string | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel('command-center')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pipeline_transactions' },
        (payload) => {
          const tx = payload.new as Record<string, unknown>;
          const stages = (tx.transaction_payload as Record<string, unknown>)?.stages as Array<Record<string, unknown>> | undefined;

          setAgents((prev) =>
            prev.map((a) => {
              const stageMap: Record<string, string> = {
                'Data Analyst': 'Data Analyst',
                'CEO (Managing Partner)': 'CEO',
                CIO: 'CIO',
                'Portfolio Manager': a.name.includes('PM') ? a.name : '',
                RiskSentinel: 'RiskSentinel',
                'Execution Trader': 'Execution Trader',
              };

              const stageName = stageMap[a.name] || '';
              const stage = stages?.find((s) => s.name === stageName);

              if (stage) {
                const status = stage.status as AgentStatus;
                const error = stage.error as string | undefined;
                return {
                  ...a,
                  status,
                  lastAction: error || `Stage ${status}`,
                };
              }
              return a;
            })
          );

          setMidasSignal(
            `${(tx.asset as string) || 'N/A'} ${(tx.current_stage as string) || 'processed'}`
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="relative">
      {/* MIDAS Live Signal Banner */}
      {midasSignal && (
        <div
          className="mb-4 px-4 py-2 rounded-lg border text-xs font-mono animate-pulse-glow flex items-center gap-3"
          style={{ borderColor: '#C9A84C40', backgroundColor: '#C9A84C10' }}
        >
          <span className="w-2 h-2 rounded-full bg-[#C9A84C] animate-ping" />
          <span className="text-[#C9A84C]">MIDAS SIGNAL</span>
          <span className="text-[#E8EAF0]">{midasSignal}</span>
        </div>
      )}

      {/* Building */}
      <div className="relative border-2 border-[#1E2330] rounded-xl overflow-hidden bg-[#0A0C10]">
        {/* Antenna */}
        <div className="flex justify-center">
          <div className="w-1 h-8 bg-[#1E2330]" />
        </div>
        <div className="flex justify-center -mt-1">
          <div className="w-4 h-4 rounded-full border-2 border-[#C9A84C] bg-[#C9A84C]/20 animate-pulse-glow" />
        </div>

        {/* Floors */}
        {FLOORS.map((floor) => (
          <div
            key={floor.id}
            className="relative border-b border-[#1E2330] last:border-b-0"
          >
            {/* Floor background stripes */}
            <div
              className="absolute inset-0 opacity-[0.03]"
              style={{
                backgroundImage: `repeating-linear-gradient(90deg, ${floor.color} 0px, ${floor.color} 2px, transparent 2px, transparent 40px)`,
              }}
            />

            <div className="relative flex items-stretch min-h-[140px]">
              {/* Floor label sidebar */}
              <div
                className="w-28 flex flex-col justify-center items-center p-3 border-r border-[#1E2330] shrink-0"
                style={{ backgroundColor: `${floor.color}08` }}
              >
                <span
                  className="text-[10px] font-bold tracking-widest text-center"
                  style={{ color: floor.color }}
                >
                  {floor.label}
                </span>
                <span className="text-[8px] text-[#6B7280] mt-1 text-center">
                  {floor.sublabel}
                </span>
                <span className="text-[10px] font-mono text-[#6B7280] mt-2">
                  FLOOR {floor.id}
                </span>
              </div>

              {/* Agents area */}
              <div className="flex-1 flex items-center justify-around px-6 py-4">
                {floor.agents.map((agentDef) => {
                  const agent = agents.find((a) => a.name === agentDef.name);
                  if (!agent) return null;
                  return (
                    <div key={agent.name} className="relative">
                      <AgentCharacter agent={agent} isConnected={false} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

        {/* Foundation */}
        <div className="h-3 bg-gradient-to-t from-[#1E2330]/50 to-transparent" />
      </div>

      {/* MIDAS Radar — below the building */}
      <div className="mt-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[10px] font-bold text-[#C9A84C] tracking-widest">MIDAS</span>
          <span className="text-[10px] text-[#6B7280]">RADAR SCANNER</span>
          <span className="flex-1 border-t border-[#1E2330]" />
          <span className="text-[8px] text-[#6B7280] font-mono">v0.1</span>
        </div>
        <MidasRadar />
      </div>

      {/* Status Summary */}
      <div className="mt-4 grid grid-cols-5 gap-2">
        {(['idle', 'processing', 'approved', 'rejected', 'error'] as AgentStatus[]).map((status) => {
          const count = agents.filter((a) => a.status === status).length;
          const colors: Record<AgentStatus, string> = {
            idle: '#6B7280',
            processing: '#C9A84C',
            approved: '#00D4AA',
            rejected: '#E53E3E',
            error: '#E53E3E',
          };
          return (
            <div
              key={status}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border"
              style={{ borderColor: `${colors[status]}30`, backgroundColor: `${colors[status]}08` }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: colors[status] }}
              />
              <span className="text-[10px] text-[#6B7280] uppercase">{status}</span>
              <span className="text-xs font-bold" style={{ color: colors[status] }}>
                {count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}