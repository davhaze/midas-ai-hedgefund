'use client';

interface RiskMeterProps {
  currentVar: number;
  varLimit: number;
  currentDrawdown: number;
  maxDrawdown: number;
}

export function RiskMeter({ currentVar, varLimit, currentDrawdown, maxDrawdown }: RiskMeterProps) {
  const varRatio = varLimit > 0 ? Math.min(currentVar / varLimit, 1) : 0;
  const ddRatio = maxDrawdown > 0 ? Math.min(currentDrawdown / maxDrawdown, 1) : 0;
  const varColor = varRatio > 0.9 ? '#E53E3E' : varRatio > 0.6 ? '#C9A84C' : '#00D4AA';
  const ddColor = ddRatio > 0.9 ? '#E53E3E' : ddRatio > 0.6 ? '#C9A84C' : '#00D4AA';

  return (
    <div className="bg-[#111318] rounded-lg border border-[#1E2330] p-4">
      <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-4">Risk Monitor</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-[10px] text-[#6B7280] mb-1">VaR Actual / Límite</p>
          <div className="relative h-24 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
              <circle cx="36" cy="36" r="30" fill="none" stroke="#1E2330" strokeWidth="6" />
              <circle cx="36" cy="36" r="30" fill="none" stroke={varColor} strokeWidth="6"
                strokeDasharray={`${2 * Math.PI * 30 * varRatio} ${2 * Math.PI * 30 * (1 - varRatio)}`}
                strokeLinecap="round" className="transition-all duration-1000" />
            </svg>
            <div className="absolute text-center">
              <p className={`text-lg font-bold font-mono`} style={{ color: varColor }}>
                ${currentVar.toLocaleString()}
              </p>
              <p className="text-[10px] text-[#6B7280]">de ${varLimit.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div>
          <p className="text-[10px] text-[#6B7280] mb-1">Drawdown / Máx</p>
          <div className="relative h-24 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
              <circle cx="36" cy="36" r="30" fill="none" stroke="#1E2330" strokeWidth="6" />
              <circle cx="36" cy="36" r="30" fill="none" stroke={ddColor} strokeWidth="6"
                strokeDasharray={`${2 * Math.PI * 30 * ddRatio} ${2 * Math.PI * 30 * (1 - ddRatio)}`}
                strokeLinecap="round" className="transition-all duration-1000" />
            </svg>
            <div className="absolute text-center">
              <p className={`text-lg font-bold font-mono`} style={{ color: ddColor }}>
                ${currentDrawdown.toLocaleString()}
              </p>
              <p className="text-[10px] text-[#6B7280]">de ${maxDrawdown.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}