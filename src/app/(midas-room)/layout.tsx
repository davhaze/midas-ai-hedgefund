'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ROOM_NAV = [
  { href: '/feed', label: 'Live Feed', icon: '📡' },
  { href: '/history', label: 'History', icon: '📋' },
  { href: '/account', label: 'My Account', icon: '👤' },
];

export default function MidasRoomLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#0A0C10]">
      <header className="border-b border-[#1E2330] bg-[#111318]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-[#C9A84C] font-bold text-lg">Midas</Link>
            <span className="text-[#E8EAF0] text-sm">Room</span>
          </div>
          <div className="flex items-center gap-2">
            {ROOM_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  pathname.startsWith(item.href)
                    ? 'bg-[#C9A84C]/10 text-[#C9A84C] border border-[#C9A84C]/20'
                    : 'text-[#6B7280] hover:text-[#E8EAF0]'
                }`}
              >
                {item.icon} {item.label}
              </Link>
            ))}
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4">{children}</main>
    </div>
  );
}