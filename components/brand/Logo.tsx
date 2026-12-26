import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden="true">
      <circle cx="20" cy="18" r="16" fill="var(--coral)" />
      <path d="M8 27 L4 38 L16 30 Z" fill="var(--coral)" />
      <text
        x="20"
        y="24.5"
        textAnchor="middle"
        fontFamily="var(--font-fraunces), Georgia, serif"
        fontWeight="700"
        fontSize="19"
        fill="#FFFFFF"
      >
        C
      </text>
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)} aria-label="Cognihire home">
      <LogoMark />
      <span className="font-display text-[1.45rem] font-semibold leading-none">Cognihire</span>
    </Link>
  );
}
