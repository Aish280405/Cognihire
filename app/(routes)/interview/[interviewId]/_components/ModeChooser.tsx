"use client";

import { useQuery } from "convex/react";
import { Keyboard } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Orb } from "@/components/brand/Orb";
import { NOT_AFFILIATED } from "@/lib/companies";
import { roundLabel, type Round } from "@/lib/round";

type Question = { question: string; type: string; difficulty: string };

export default function ModeChooser({
  jobTitle,
  questions,
  round,
  onPick,
}: {
  jobTitle?: string;
  questions: Question[];
  round?: Round;
  onPick: (mode: "voice" | "text") => void;
}) {
  const wallet = useQuery(api.billing.getMyWallet);
  const textLeft = wallet
    ? !wallet.enforced
      ? null
      : wallet.textUnlimited
        ? "Unlimited text interviews"
        : `${wallet.freeTextLeft + wallet.textInterviews} text ${wallet.freeTextLeft + wallet.textInterviews === 1 ? "interview" : "interviews"} left`
    : null;
  const counts = questions.reduce<Record<string, number>>((acc, q) => {
    acc[q.type] = (acc[q.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <p className="font-mono text-[11px] tracking-[0.18em] text-coral uppercase">
        {roundLabel(round) ?? "Your interview is ready"}
      </p>
      <h1 className="font-display mt-2 text-[40px] leading-tight sm:text-5xl">{jobTitle || "Mock interview"}</h1>
      <p className="mt-3 text-[15px] text-muted-foreground">
        {round
          ? `A ${round.minutes}-minute round in ${round.phases.length} parts, planned from your resume. How do you want to answer?`
          : `${questions.length} questions planned from your resume. How do you want to answer?`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {round
          ? round.phases.map((p) => (
              <span key={p.id} className="rounded-full border border-border bg-card px-3 py-1 text-[12.5px]">
                {p.title} · {p.minutes} min
              </span>
            ))
          : Object.entries(counts).map(([type, n]) => (
              <span key={type} className="rounded-full border border-border bg-card px-3 py-1 text-[12.5px] capitalize">
                {n} {type}
              </span>
            ))}
      </div>
      {round && round.companyId !== "general" && <p className="mt-3 text-[12px] text-subtle">{NOT_AFFILIATED(round.companyName)}</p>}

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <button
          onClick={() => onPick("voice")}
          className="group relative overflow-hidden rounded-[32px] bg-ink p-7 text-left text-[#F3EEE6] shadow-soft transition hover:-translate-y-1 sm:p-8"
        >
          <div className="pointer-events-none absolute -top-10 -right-10 size-64 rounded-full bg-coral/30 blur-[70px]" />
          <div className="relative flex items-start justify-between">
            <span className="rounded-full bg-coral px-3 py-1 text-[11px] font-bold tracking-wider text-white">RECOMMENDED</span>
            <div className="-mt-10 -mr-10">
              <Orb size={56} state="listening" />
            </div>
          </div>
          <h2 className="font-display relative -mt-4 text-3xl">Voice interview</h2>
          <p className="relative mt-2 text-[15px] leading-relaxed text-[#BDB6C9]">
            Talk with an AI interviewer that listens and asks follow-ups, like the real thing. Up to {round?.minutes ?? 20} minutes.
          </p>
          <p className="relative mt-6 text-[14px] font-semibold text-[#FF8A6B] group-hover:underline">Start talking →</p>
        </button>

        <button
          onClick={() => onPick("text")}
          className="group relative overflow-hidden rounded-[32px] border border-sky bg-sky-soft p-7 text-left shadow-lift transition hover:-translate-y-1 sm:p-8 dark:border-line"
        >
          <div className="flex items-start justify-between">
            <span className="rounded-full bg-card px-3 py-1 text-[11px] font-bold tracking-wider text-sky-ink">AT YOUR PACE</span>
            <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-card text-sky-ink shadow-lift">
              <Keyboard className="size-7" />
            </span>
          </div>
          <h2 className="font-display mt-6 text-3xl">Text interview</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            Type your answers one question at a time. Good for a quiet library or a first run.
          </p>
          <p className="mt-6 text-[14px] font-semibold text-sky-ink group-hover:underline">Start typing →</p>
          {textLeft && <p className="mt-2 text-[12.5px] text-sky-ink/70">{textLeft}</p>}
        </button>
      </div>
    </div>
  );
}
