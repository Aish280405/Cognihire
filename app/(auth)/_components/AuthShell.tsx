import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Orb } from "@/components/brand/Orb";
import { StickyNote } from "@/components/brand/StickyNote";
import { Glow } from "@/components/brand/Glow";
import { ThemeToggle } from "@/components/ThemeToggle";

export function AuthShell({ children, title }: { children: ReactNode; title: string }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink p-12 text-[#F3EEE6] lg:flex lg:flex-col">
        <div className="pointer-events-none absolute top-1/3 left-1/2 size-[420px] -translate-x-1/2 rounded-full bg-coral/25 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 size-80 rounded-full bg-[#6FA8E8]/25 blur-[90px]" />
        <div className="relative [&_span]:text-[#F3EEE6]">
          <Logo />
        </div>
        <div className="relative flex flex-1 flex-col items-center justify-center">
          <Orb size={120} state="listening" />
          <p className="font-display mt-4 max-w-sm text-center text-4xl leading-tight">
            Practice the interview before the <em className="text-[#FF8A6B]">interview.</em>
          </p>
        </div>
        <div className="relative w-64 self-end">
          <StickyNote label="FEEDBACK" tilt={-4}>
            <p className="font-display text-2xl font-semibold text-ink">8/10</p>
            <p className="mt-1">Good STAR answer. Add one number.</p>
          </StickyNote>
        </div>
      </div>

      <div className="relative flex flex-col items-center justify-center px-5 py-10">
        <Glow color="sky" className="top-10 right-10 size-64" />
        <Glow color="butter" className="bottom-10 left-10 size-56" />
        <div className="absolute top-5 right-5 flex items-center gap-3">
          <ThemeToggle />
        </div>
        <div className="relative mb-6 lg:hidden">
          <Logo />
        </div>
        <h1 className="font-display relative mb-6 text-3xl">{title}</h1>
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
