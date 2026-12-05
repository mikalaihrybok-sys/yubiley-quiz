"use client";

interface TimerRingProps {
  remaining: number;
  total: number;
  large?: boolean;
}

export function TimerRing({ remaining, total, large = false }: TimerRingProps) {
  const size = large ? 160 : 62;
  const stroke = large ? 10 : 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = total > 0 ? remaining / total : 0;
  const urgent = remaining <= 5;

  return (
    <div
      className={`glass relative inline-flex shrink-0 items-center justify-center rounded-full ${
        urgent ? "timer-pulse" : ""
      }`}
      style={{ width: size + 10, height: size + 10 }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(61,46,52,0.1)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={urgent ? "#C06B6B" : "#C4A574"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-200"
        />
      </svg>
      <span
        className={`absolute tabular-nums font-black tracking-tight ${
          large ? "text-5xl" : "text-lg"
        } ${urgent ? "text-danger" : "text-ink"}`}
      >
        {remaining}
      </span>
    </div>
  );
}
