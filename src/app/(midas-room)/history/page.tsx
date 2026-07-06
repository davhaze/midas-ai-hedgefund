'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { SignalHistory } from '@/components/room/SignalHistory';

interface Signal {
  id: string;
  asset: string;
  direction: 'LONG' | 'SHORT';
  entry_zone_low: number;
  entry_zone_high: number;
  stop_loss: number;
  take_profit_1: number;
  take_profit_2: number;
  confidence: 'A' | 'B' | 'C';
  analysis_summary?: string;
  published_at: string;
}

export default function HistoryPage() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('room_signals')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(100)
      .then(({ data }) => {
        if (data) setSignals(data as Signal[]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#E8EAF0]">Signal History</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">Complete historical record of all published signals</p>
        </div>
        <p className="text-xs text-[#6B7280] font-mono">{signals.length} signals</p>
      </div>
      <SignalHistory signals={signals} loading={loading} />
    </div>
  );
}