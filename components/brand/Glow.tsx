import { cn } from "@/lib/utils";

const COLORS = {
  peach: "bg-peach/50 dark:bg-coral/15",
  sky: "bg-sky dark:bg-sky-deep/25",
  butter: "bg-butter dark:bg-butter/10",
  coral: "bg-coral/25",
} as const;

/** Soft blurred color blob for backgrounds. Position it with className. */
export function Glow({ color, className }: { color: keyof typeof COLORS; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute rounded-full blur-[90px]", COLORS[color], className)}
    />
  );
}
