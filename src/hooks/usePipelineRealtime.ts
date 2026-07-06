'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export interface PipelineStage {
  name: string;
  status: 'pending' | 'processing' | 'approved' | 'rejected' | 'error' | 'skipped';
  timeMs: number;
  output?: unknown;
  error?: string;
}

export interface PipelineStatus {
  transactionId: string;
  signalId: string;
  stages: PipelineStage[];
  totalTimeMs: number;
  status: string;
  error?: string;
}

export function usePipelineRealtime() {
  const [pipelines, setPipelines] = useState<PipelineStatus[]>([]);
  const [latestSignal, setLatestSignal] = useState<PipelineStatus | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel('pipeline-transactions-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pipeline_transactions' },
        (payload) => {
          const tx = payload.new as Record<string, unknown>;
          const pl = tx.transaction_payload as Record<string, unknown>;
          const stages = (pl.stages as PipelineStage[]) || [];
          const totalTimeMs = stages.reduce((sum, s) => sum + (s.timeMs || 0), 0);
          const status: PipelineStatus = {
            transactionId: tx.id as string,
            signalId: tx.signal_id as string,
            stages,
            totalTimeMs,
            status: tx.status as string,
            error: tx.status === 'error' ? (pl.error as string) : undefined,
          };
          setPipelines(prev => [status, ...prev].slice(0, 50));
          setLatestSignal(status);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return { pipelines, latestSignal };
}