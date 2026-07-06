'use client';

import { useEffect } from 'react';

export function PLTicker({ pnl, label = 'P&L Today' }: { pnl: number; label?: string }) {
  const color = pnl >= 0 ? '#00D4AA' : '#E53E3E';
  const prefix = pnl >= 0 ? '+' : '';

  return (
    <div className="text-center">
      <p className="text-[10px] text-[#6B7280] uppercase tracking-wider">{label}</p>
      <p className="text-3xl font-bold font-mono transition-colors duration-500 tabular-nums" style={{ color }}>
        {prefix}${pnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </p>
    </div>
  );
}