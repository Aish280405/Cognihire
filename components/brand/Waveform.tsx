import { cn } from "@/lib/utils";

const HEIGHTS = [6, 10, 16, 24, 30, 22, 36, 46, 34, 26, 40, 26, 34, 46, 36, 22, 30, 24, 16, 10, 6];

/** Decorative animated waveform. `active=false` freezes it at a low level. */
export function Waveform({
  bars = HEIGHTS.length,
  active = true,
  className,
  barClassName = "bg-peach",
  maxHeight = 46,
}: {
  bars?: number;
  active?: boolean;
  className?: string;
  barClassName?: string;
  maxHeight?: number;
}) {
  return (
    <div className={cn("flex items-center gap-[5px]", className)} style={{ height: maxHeight }} aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => {
        const h = HEIGHTS[i % HEIGHTS.length] * (maxHeight / 46);
        return (
          <span
            key={i}
            className={cn("w-1 origin-center rounded-full", active && "animate-wave", barClassName)}
            style={{
              height: h,
              animationDelay: `${(i % 7) * 0.12}s`,
              transform: active ? undefined : "scaleY(0.35)",
            }}
          />
        );
      })}
    </div>
  );
}
