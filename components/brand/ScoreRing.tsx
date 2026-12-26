import { cn } from "@/lib/utils";

/** Circular score out of 10. */
export function ScoreRing({
  score,
  size = 120,
  stroke = 12,
  color = "var(--coral)",
  track = "var(--line)",
  label,
  className,
  valueClassName,
}: {
  score: number | null;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  label?: string;
  className?: string;
  valueClassName?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score == null ? 0 : Math.max(0, Math.min(score / 10, 1));

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          style={{ transition: "stroke-dasharray 900ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("font-display font-semibold leading-none", valueClassName)} style={{ fontSize: size * 0.3 }}>
          {score == null ? "–" : score.toFixed(1)}
        </span>
        {label && <span className="mt-1 text-[11px] text-subtle">{label}</span>}
      </div>
    </div>
  );
}
