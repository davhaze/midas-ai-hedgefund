'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function OrdersPage() {
  const [tickets, setTickets] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    supabase.from('execution_tickets').select('*').order('created_at', { ascending: false }).limit(50).then(({ data }) => {
      if (data) setTickets(data);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#E8EAF0]">Execution Orders</h1>
        <p className="text-xs text-[#6B7280] mt-0.5">Broker orders with approval chain status</p>
      </div>

      <div className="bg-[#111318] rounded-lg border border-[#1E2330] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1E2330]">
                {['Time', 'Asset', 'Dir', 'Size', 'Entry', 'SL', 'TP', 'Broker', 'Status', 'Paper'].map(h => (
                  <th key={h} className="text-left p-3 text-[#6B7280] font-medium uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tickets.length === 0 ? (
                <tr><td colSpan={10} className="p-6 text-center text-[#6B7280] italic">No orders executed yet</td></tr>
              ) : tickets.map((t) => (
                <tr key={t.id as string} className="border-b border-[#1E2330]/50 hover:bg-[#0A0C10] font-mono">
                  <td className="p-3 text-[#6B7280]">{new Date(t.created_at as string).toLocaleTimeString()}</td>
                  <td className="p-3 font-semibold text-[#E8EAF0]">{t.asset as string}</td>
                  <td className="p-3">
                    <span className={`px-1 py-0.5 rounded text-[10px] font-bold ${t.direction === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                      {t.direction as string}
                    </span>
                  </td>
                  <td className="p-3">{Number(t.size).toFixed(2)}</td>
                  <td className="p-3 text-[#E8EAF0]">{t.entry_price ? `$${Number(t.entry_price).toFixed(2)}` : '—'}</td>
                  <td className="p-3 text-red-400">{t.stop_loss ? `$${Number(t.stop_loss).toFixed(2)}` : '—'}</td>
                  <td className="p-3 text-emerald-400">{t.take_profit ? `$${Number(t.take_profit).toFixed(2)}` : '—'}</td>
                  <td className="p-3 uppercase text-[#6B7280]">{t.broker as string}</td>
                  <td className="p-3">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      t.status === 'filled' ? 'bg-emerald-500/20 text-emerald-400' :
                      t.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                      t.status === 'error' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-800 text-gray-400'
                    }`}>{t.status as string}</span>
                  </td>
                  <td className="p-3 text-[#6B7280]">{t.paper_trade ? '📄' : '💵'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}