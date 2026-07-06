'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/command-center', label: 'Command Center', icon: '🏢' },
  { href: '/pipeline', label: 'Pipeline', icon: '⚡' },
  { href: '/signals', label: 'Signals', icon: '📡' },
  { href: '/orders', label: 'Orders', icon: '📋' },
  { href: '/risk', label: 'Risk', icon: '🛡️' },
  { href: '/agents', label: 'Agents', icon: '🤖' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#0A0C10] flex">
      <aside className="w-56 bg-[#111318] border-r border-[#1E2330] flex flex-col">
        <div className="p-4 border-b border-[#1E2330]">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-[#C9A84C] font-bold text-lg">Midas</span>
            <span className="text-[#E8EAF0] font-bold text-lg">AI</span>
          </Link>
          <p className="text-[10px] text-[#6B7280] mt-0.5">Command Center</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-2 rounded text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#C9A84C]/10 text-[#C9A84C] border border-[#C9A84C]/20'
                    : 'text-[#6B7280] hover:text-[#E8EAF0] hover:bg-[#0A0C10]'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#1E2330]">
          <div className="flex items-center gap-2 px-3 py-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-[10px] text-[#6B7280]">All Systems Nominal</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}