"use client";

import Link from "next/link";
import { ArrowRight, Lightbulb, Target } from "lucide-react";
import { StickyNote } from "@/components/brand/StickyNote";
import { GENERAL_TIPS, buildPrepTips } from "@/lib/prep-tips";
import type { Interview } from "@/lib/interview-stats";

export default function PrepTips({ interviews }: { interviews: Interview[] }) {
  const t = buildPrepTips(interviews);

  return (
    <section className="relative mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[28px]">Your prep plan</h2>
        <p className="text-[13px] text-subtle">
          {t.hasData ? "Built from your feedback reports" : "Finish an interview to get tips based on your answers"}
        </p>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_1fr_0.8fr]">
        {/* Focus skill, or general tips for new users */}
        <div className="rounded-[28px] border border-sky bg-sky-soft p-7 dark:border-line">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-card text-sky-ink">
              <Target className="size-5" />
            </span>
            <div>
              <p className="text-[13px] text-sky-ink/80">{t.focus ? "Focus area" : "Start here"}</p>
              <p className="font-display text-xl">
                {t.focus ? (
                  <>
                    {t.focus.label} <span className="text-base text-sky-ink/70">· {t.focus.average.toFixed(1)} avg</span>
                  </>
                ) : (
                  "Interview basics"
                )}
              </p>
            </div>
          </div>
          <ul className="mt-5 space-y-3">
            {(t.focus?.tips ?? GENERAL_TIPS.filter((g) => g !== t.tipOfTheDay).slice(0, 3)).map((tip) => (
              <li key={tip} className="flex gap-3 text-[14.5px] leading-relaxed">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-sky-deep" />
                {tip}
              </li>
            ))}
          </ul>
        </div>

        {/* From recent feedback */}
        <div className="rounded-[28px] bg-coral-soft p-7">
          <p className="font-display text-xl text-coral-ink">From your recent feedback</p>
          {t.recentFixes.length ? (
            <ul className="mt-5 space-y-3">
              {t.recentFixes.map((f) => (
                <li key={f.text}>
                  <Link href={`/interview/${f.interviewId}`} className="group flex gap-3 text-[14.5px]">
                    <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-peach/60 text-[#B3301A]">
                      <ArrowRight className="size-3.5" />
                    </span>
                    <span>
                      {f.text}
                      <span className="block text-[12px] text-coral-ink/70 group-hover:underline">from {f.from}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14.5px] leading-relaxed text-coral-ink/80">
              After your first interview, the things to work on from each report show up here, so you can practice them next time.
            </p>
          )}
          {t.weakCompetency && (
            <div className="mt-5 rounded-2xl bg-card/70 p-4">
              <p className="text-[12.5px] text-muted-foreground">Weakest {t.weakCompetency.company}-style competency</p>
              <p className="mt-0.5 font-semibold">
                {t.weakCompetency.label} · {t.weakCompetency.score.toFixed(1)}
              </p>
              <p className="mt-1 text-[13.5px] text-muted-foreground">
                Prepare two STAR stories that clearly show {t.weakCompetency.label.toLowerCase()}, with a measurable result.
              </p>
            </div>
          )}
        </div>

        {/* Tip of the day */}
        <div className="flex flex-col gap-4">
          <StickyNote label="TIP OF THE DAY" tilt={-2}>
            <span className="flex gap-2">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-[#B8860B]" />
              {t.tipOfTheDay}
            </span>
          </StickyNote>
          <Link href="/how-it-works" className="px-1 text-[13px] font-semibold text-sky-ink hover:underline">
            More tips for voice interviews →
          </Link>
        </div>
      </div>
    </section>
  );
}
