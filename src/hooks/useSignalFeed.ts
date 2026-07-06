'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export interface SignalEvent {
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

export function useSignalFeed() {
  const [signals, setSignals] = useState<SignalEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    supabase
      .from('room_signals')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (data) setSignals(data as SignalEvent[]);
        setLoading(false);
      });

    const channel = supabase
      .channel('room-signals-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'room_signals' },
        (payload) => {
          setSignals(prev => [payload.new as SignalEvent, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return { signals, loading };
}