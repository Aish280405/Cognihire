import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** Light-butter sticky note with a sky-blue tape strip. Stays light in dark mode on purpose. */
export function StickyNote({
  label,
  children,
  tilt = -2,
  className,
}: {
  label?: string;
  children: ReactNode;
  tilt?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("relative rounded-md border border-[#F3E3A8] bg-butter px-5 pb-4 pt-5 text-[#4A3F1F] shadow-lift", className)}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <div className="absolute -top-2 left-1/2 h-4 w-16 -translate-x-1/2 rotate-[-3deg] bg-sky/90" />
      {label && (
        <p className="mb-1.5 font-mono text-[10.5px] tracking-[0.15em] text-[#8A6D1F]">{label}</p>
      )}
      <div className="text-[13.5px] leading-relaxed">{children}</div>
    </div>
  );
}
