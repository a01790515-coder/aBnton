import type { VasoState } from "../lib/vaso";

/**
 * "El Vaso" — a graduated glass container with marks at 60/120/180,
 * split vertically into 50% Passenger (left) and 50% Driver (right).
 */
export function VasoGraph({
  vaso,
  co2,
  labels,
  height = 340,
}: {
  vaso: VasoState;
  co2: number;
  labels: { passenger: string; driver: string; co2: string };
  height?: number;
}) {
  const W = 220;
  const H = height;
  const padTop = 24;
  const padBottom = 28;
  const glassTop = padTop;
  const glassBottom = H - padBottom;
  const glassH = glassBottom - glassTop;
  const midX = W / 2;

  // Marks at 60/120/180 scaled to the active goal.
  const marks = [60, 120, 180].filter((m) => m <= vaso.goal);
  const yForValue = (v: number) => glassBottom - (v / vaso.goal) * glassH;

  const passFillH = (vaso.passengerCredited / vaso.half) * glassH;
  const driverFillH = (vaso.driverCredited / vaso.half) * glassH;
  const pendingH = (Math.min(vaso.pendingBalance, vaso.half) / vaso.half) * glassH;

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="drop-shadow-sm">
        {/* glass body */}
        <defs>
          <clipPath id="glassClip">
            <path d={`M 20 ${glassTop} L ${W - 20} ${glassTop} L ${W - 34} ${glassBottom} L 34 ${glassBottom} Z`} />
          </clipPath>
          <linearGradient id="passGrad" x1="0" x2="0" y1="1" y2="0">
            <stop offset="0" stopColor="#60a5fa" />
            <stop offset="1" stopColor="#3b82f6" />
          </linearGradient>
          <linearGradient id="drvGrad" x1="0" x2="0" y1="1" y2="0">
            <stop offset="0" stopColor="#34d399" />
            <stop offset="1" stopColor="#10b981" />
          </linearGradient>
        </defs>

        {/* fills clipped to glass shape */}
        <g clipPath="url(#glassClip)">
          <rect x="0" y="0" width={W} height={H} fill="#f1f5f9" />
          {/* passenger (left half) */}
          <rect x="0" y={glassBottom - passFillH} width={midX} height={passFillH} fill="url(#passGrad)" />
          {/* driver (right half) */}
          <rect x={midX} y={glassBottom - driverFillH} width={midX} height={driverFillH} fill="url(#drvGrad)" />
          {/* pending balance (hatched on driver side above credited) */}
          {pendingH > 0 && (
            <rect
              x={midX}
              y={glassBottom - driverFillH - pendingH}
              width={midX}
              height={pendingH}
              fill="#f59e0b"
              opacity={0.45}
            />
          )}
          {/* center divider */}
          <line x1={midX} y1={glassTop} x2={midX} y2={glassBottom} stroke="#ffffff" strokeWidth="2" strokeDasharray="4 4" />
        </g>

        {/* glass outline */}
        <path
          d={`M 20 ${glassTop} L ${W - 20} ${glassTop} L ${W - 34} ${glassBottom} L 34 ${glassBottom} Z`}
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* graduation marks */}
        {marks.map((m) => {
          const y = yForValue(m);
          return (
            <g key={m}>
              <line x1="26" y1={y} x2={W - 26} y2={y} stroke="#0f172a" strokeWidth="1" strokeDasharray="2 3" opacity="0.5" />
              <text x={W - 22} y={y + 4} fontSize="11" fontWeight="700" fill="#0f172a">{m}</text>
            </g>
          );
        })}

        {/* side labels */}
        <text x={midX / 2} y={glassTop - 8} fontSize="10" fontWeight="700" fill="#2563eb" textAnchor="middle">
          {labels.passenger}
        </text>
        <text x={midX + midX / 2} y={glassTop - 8} fontSize="10" fontWeight="700" fill="#059669" textAnchor="middle">
          {labels.driver}
        </text>
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-3 text-center w-full max-w-xs">
        <div className="rounded-xl bg-blue-50 p-2">
          <div className="text-lg font-extrabold text-blue-600">{vaso.passengerCredited.toFixed(1)}</div>
          <div className="text-[11px] font-semibold text-blue-700/70">{labels.passenger}</div>
        </div>
        <div className="rounded-xl bg-emerald-50 p-2">
          <div className="text-lg font-extrabold text-emerald-600">{vaso.driverCredited.toFixed(1)}</div>
          <div className="text-[11px] font-semibold text-emerald-700/70">{labels.driver}</div>
        </div>
      </div>
      <div className="mt-2 rounded-xl bg-slate-900 px-4 py-2 text-center text-white w-full max-w-xs">
        <span className="text-sm font-semibold">{labels.co2}: </span>
        <span className="text-lg font-extrabold">{co2.toFixed(1)} kg</span>
      </div>
    </div>
  );
}
