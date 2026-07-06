import CommandCenter from '@/components/dashboard/CommandCenter';

export const metadata = {
  title: 'Command Center — Midas AI Hedge Fund',
};

export default function CommandCenterPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#E8EAF0] tracking-tight">
            <span className="text-[#C9A84C]">◈</span> Command Center
          </h1>
          <p className="text-[11px] text-[#6B7280] mt-0.5">
            Midas AI Hedge Fund · Live Operations Dashboard
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#1E2330] bg-[#111318]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] text-[#6B7280] font-mono">LIVE</span>
        </div>
      </div>
      <CommandCenter />
    </div>
  );
}