"use client";

interface TimerRingProps {
  remaining: number;
  total: number;
  large?: boolean;
}

export function TimerRing({ remaining, total, large = false }: TimerRingProps) {
  const size = large ? 120 : 64;
  const stroke = large ? 9 : 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = total > 0 ? remaining / total : 0;
  const urgent = remaining <= 5;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${
        urgent ? "timer-pulse" : ""
      }`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(42,61,56,0.12)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={urgent ? "#B85A5A" : "#B89A4E"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-200"
        />
      </svg>
      <span
        className={`absolute tabular-nums font-black ${
          large ? "text-3xl" : "text-lg"
        } ${urgent ? "text-danger" : "text-ink"}`}
      >
        {remaining}
      </span>
    </div>
  );
}
