'use client';

import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0A0C10]">
      <div className="text-center space-y-6 max-w-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#C9A84C]/10 border border-[#C9A84C]/20 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-[#C9A84C] font-mono">System Initializing</span>
        </div>

        <h1 className="text-4xl font-bold text-[#E8EAF0] tracking-tight">
          Midas AI
          <span className="text-[#C9A84C]"> Hedge Fund</span>
        </h1>

        <p className="text-[#6B7280] text-sm leading-relaxed">
          Institutional-grade autonomous hedge fund powered by a 7-agent AI network.
          Real-time market analysis, hierarchical risk validation, and automated execution.
        </p>

        <div className="flex items-center justify-center gap-3 pt-4">
          <Link
            href="/login"
            className="px-6 py-2 bg-[#C9A84C] text-[#0A0C10] text-sm font-semibold rounded-lg hover:bg-[#C9A84C]/90 transition-colors"
          >
            Admin Login
          </Link>
          <Link
            href="/feed"
            className="px-6 py-2 border border-[#1E2330] text-[#E8EAF0] text-sm font-semibold rounded-lg hover:bg-[#111318] transition-colors"
          >
            Midas Room
          </Link>
        </div>

        <div className="pt-8 grid grid-cols-3 gap-4 text-center">
          <div className="p-3 bg-[#111318] rounded-lg border border-[#1E2330]">
            <p className="text-2xl font-bold text-[#C9A84C]">7</p>
            <p className="text-[10px] text-[#6B7280]">AI Agents</p>
          </div>
          <div className="p-3 bg-[#111318] rounded-lg border border-[#1E2330]">
            <p className="text-2xl font-bold text-[#00D4AA]">&lt;8s</p>
            <p className="text-[10px] text-[#6B7280]">Pipeline Latency</p>
          </div>
          <div className="p-3 bg-[#111318] rounded-lg border border-[#1E2330]">
            <p className="text-2xl font-bold text-[#E53E3E]">0</p>
            <p className="text-[10px] text-[#6B7280]">Compromises</p>
          </div>
        </div>
      </div>
    </div>
  );
}