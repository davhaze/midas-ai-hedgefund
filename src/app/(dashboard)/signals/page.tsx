'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export default function SignalsPage() {
  const [signals, setSignals] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('midas_signals')
      .select('*')
      .order('received_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setSignals(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#E8EAF0]">Midas Signals</h1>
        <p className="text-xs text-[#6B7280] mt-0.5">Historical signal log from TradingView webhook</p>
      </div>

      <div className="bg-[#111318] rounded-lg border border-[#1E2330] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1E2330]">
                {['Time', 'Asset', 'Direction', 'Timeframe', 'Trend', 'Confidence', 'Liquidity', 'Volume'].map((h) => (
                  <th key={h} className="text-left p-3 text-[#6B7280] font-medium uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="p-6 text-center text-[#6B7280] italic">Loading...</td></tr>
              ) : signals.length === 0 ? (
                <tr><td colSpan={8} className="p-6 text-center text-[#6B7280] italic">No signals received yet</td></tr>
              ) : (
                signals.map((s) => (
                  <tr key={s.id as string} className="border-b border-[#1E2330]/50 hover:bg-[#0A0C10] transition-colors">
                    <td className="p-3 font-mono text-[#6B7280]">
                      {new Date(s.received_at as string).toLocaleString()}
                    </td>
                    <td className="p-3 font-semibold text-[#E8EAF0] font-mono">{s.asset as string}</td>
                    <td className="p-3">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${s.direction === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {s.direction as string}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[#6B7280]">{s.timeframe as string}</td>
                    <td className="p-3">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        s.trend_primary === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400' :
                        s.trend_primary === 'BEARISH' ? 'bg-red-500/20 text-red-400' :
                        'bg-gray-800 text-gray-400'
                      }`}>
                        {s.trend_primary as string}
                      </span>
                    </td>
                    <td className="p-3 font-mono">{(Number(s.confidence_score) * 100).toFixed(0)}%</td>
                    <td className="p-3 font-mono text-[#6B7280]">${Number(s.liquidity_inflection).toLocaleString()}</td>
                    <td className="p-3 font-mono text-[#6B7280]">${Number(s.institutional_volume).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}