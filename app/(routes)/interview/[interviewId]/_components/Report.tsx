"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useMutation } from "convex/react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Download, RotateCcw } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Orb } from "@/components/brand/Orb";
import { ScoreRing } from "@/components/brand/ScoreRing";
import { StickyNote } from "@/components/brand/StickyNote";
import { Glow } from "@/components/brand/Glow";
import { formatDuration, interviewScore, scoreTone, verdict, type Interview } from "@/lib/interview-stats";
import { NOT_AFFILIATED } from "@/lib/companies";
import { phaseForQuestion, roundLabel } from "@/lib/round";
import { cn } from "@/lib/utils";

const VERDICT_LABELS: Record<string, { label: string; cls: string }> = {
  strong_hire: { label: "Strong hire", cls: "bg-sage-soft text-sage-ink" },
  hire: { label: "Hire", cls: "bg-sky-soft text-sky-ink" },
  lean_no: { label: "Lean no hire", cls: "bg-butter text-[#8A6D1F]" },
  no_hire: { label: "No hire", cls: "bg-coral-soft text-coral-ink" },
};

const SKILLS = [
  { key: "clarity", label: "Clarity" },
  { key: "depth", label: "Depth" },
  { key: "structure", label: "Structure" },
  { key: "communication", label: "Communication" },
] as const;

export default function Report({ interview }: { interview: Interview }) {
  const router = useRouter();
  const saveFeedback = useMutation(api.interviews.saveFeedback);
  const practiceAgain = useMutation(api.interviews.practiceAgain);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [restarting, setRestarting] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const requested = useRef(false);

  const isVoice = interview.mode === "voice";
  const hasFeedback = !!interview.feedback?.length;

  const generate = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const res = await axios.post("/api/generate_feedback", {
        questions: interview.questions,
        jobTitle: interview.jobTitle,
        ...(interview.round ? { round: interview.round } : {}),
        ...(isVoice ? { transcript: interview.transcript ?? [] } : { answers: interview.answers ?? [] }),
      });
      await saveFeedback({
        interviewId: interview._id as Id<"interviews">,
        feedback: res.data.feedback,
        report: res.data.report,
      });
    } catch (e: any) {
      console.error(e);
      setGenError(e?.response?.status === 422 ? "There weren’t any answers to score in this interview." : "We couldn’t generate your feedback.");
    } finally {
      setGenerating(false);
    }
  };

  // Generate feedback once, the first time the report is opened.
  useEffect(() => {
    if (hasFeedback || requested.current) return;
    requested.current = true;
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasFeedback]);

  useEffect(() => {
    if (hasFeedback && open === null) setOpen(interview.feedback![0]?.questionIndex ?? null);
  }, [hasFeedback, interview.feedback, open]);

  const restart = async () => {
    setRestarting(true);
    try {
      const id = await practiceAgain({ interviewId: interview._id as Id<"interviews"> });
      router.push(`/interview/${id}`);
    } catch (e) {
      console.error(e);
      setRestarting(false);
    }
  };

  const score = interviewScore(interview);
  const when = new Date(interview.completedAt ?? interview.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const round = interview.round;
  const meta = [
    round ? roundLabel(round, { minutes: false }) : null,
    isVoice ? "VOICE" : "TEXT",
    when,
    formatDuration(interview.durationSec),
  ]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();
  const report = interview.report;
  const practiceVerdict = report?.verdict ? VERDICT_LABELS[report.verdict] : null;

  // Rows to show: text shows every question; voice shows the ones that were discussed.
  const byIndex = new Map((interview.feedback ?? []).map((f) => [f.questionIndex, f]));
  const rows = isVoice
    ? (interview.feedback ?? []).map((f) => f.questionIndex)
    : interview.questions.map((_, i) => i);
  const notCovered = isVoice ? interview.questions.length - rows.length : 0;

  return (
    <div className="relative">
      <Glow color="sky" className="-top-20 right-10 size-80 print:hidden" />
      <Glow color="butter" className="-top-10 right-72 size-60 print:hidden" />

      <div className="relative flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()} disabled={!hasFeedback}>
            <Download /> Download PDF
          </Button>
          <Button size="sm" onClick={restart} disabled={restarting}>
            <RotateCcw /> {restarting ? "Setting up…" : "Practice again"}
          </Button>
        </div>
      </div>

      {/* header */}
      <div className="relative mt-8 flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-coral">{meta}</p>
          <h1 className="font-display mt-2 text-[40px] leading-tight sm:text-[46px]">{interview.jobTitle || "Mock interview"}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {round ? `${round.minutes}-minute ${round.roundName} round based on your resume` : "Mock interview based on your resume"}
          </p>
          {interview.endedEarly && (
            <p className="mt-3 inline-flex rounded-full bg-butter px-3 py-1 text-[12.5px] font-semibold text-[#8A6D1F]">
              Ended early: scored on what was covered
            </p>
          )}
        </div>
        {hasFeedback && (
          <div className="flex items-center gap-5">
            <div className="text-right">
              {practiceVerdict ? (
                <span className={cn("inline-flex rounded-full px-3 py-1 text-[13px] font-bold", practiceVerdict.cls)}>
                  {practiceVerdict.label}
                </span>
              ) : (
                <p className="font-display text-xl text-coral italic">{verdict(score)}</p>
              )}
              <p className="mt-1 text-[12.5px] text-muted-foreground">{practiceVerdict ? "Practice verdict" : "Overall score"}</p>
            </div>
            <div className="rounded-full bg-card p-1 shadow-lift">
              <ScoreRing score={score} size={124} stroke={12} label="overall" />
            </div>
          </div>
        )}
      </div>

      {!hasFeedback ? (
        <div className="relative mt-10 flex flex-col items-center rounded-[32px] border border-line bg-card px-6 py-14 text-center shadow-lift">
          {generating ? (
            <>
              <Orb size={70} state="thinking" />
              <h2 className="font-display -mt-2 text-2xl">Scoring your answers…</h2>
              <p className="mt-2 text-[14.5px] text-muted-foreground">This takes about 10–20 seconds.</p>
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl">{genError ?? "Your feedback isn’t ready yet."}</h2>
              <Button className="mt-6" onClick={generate}>
                Try again
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          {report && (
            <>
              <div className="relative mt-10 grid gap-5 md:grid-cols-2">
                <div className="rounded-[28px] bg-sage-soft p-7">
                  <h2 className="font-display text-xl text-sage-ink">What went well</h2>
                  <ul className="mt-4 space-y-3">
                    {report.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-3 text-[15px]">
                        <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-[#C9DEC1] text-[#2F5A2B]">
                          <Check className="size-3.5" />
                        </span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-[28px] bg-coral-soft p-7">
                  <h2 className="font-display text-xl text-coral-ink">Work on next</h2>
                  <ul className="mt-4 space-y-3">
                    {report.improvements.map((s) => (
                      <li key={s} className="flex items-start gap-3 text-[15px]">
                        <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-peach/60 text-[#B3301A]">
                          <ArrowRight className="size-3.5" />
                        </span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="relative mt-5 grid grid-cols-2 gap-6 rounded-[28px] border border-sky bg-sky-soft p-7 md:grid-cols-4 dark:border-line">
                {SKILLS.map((s) => {
                  const v = report.skills[s.key];
                  return (
                    <div key={s.key}>
                      <p className="text-[13px] text-sky-ink/80">{s.label}</p>
                      <p className="font-display mt-1 text-[28px] leading-none">{v.toFixed(1)}</p>
                      <div className="mt-3 h-2 rounded-full bg-sky dark:bg-white/10">
                        <div
                          className={cn("h-2 rounded-full", v < 6.5 ? "bg-coral" : "bg-sky-deep")}
                          style={{ width: `${v * 10}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {report.rubric && report.rubric.length > 0 && round && (
                <div className="relative mt-5 rounded-[28px] border border-line bg-card p-7 shadow-lift">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-xl">
                      {round.companyId === "general" ? "Competencies" : `${round.companyName}-style rubric`}
                    </h2>
                    <p className="text-[12.5px] text-subtle">Practice guidance, not a prediction of a real result</p>
                  </div>
                  <div className="mt-5 space-y-5">
                    {report.rubric.map((r) => (
                      <div key={r.id} className="break-inside-avoid">
                        <div className="flex items-center justify-between gap-4">
                          <p className="font-semibold">{r.label}</p>
                          <span className={cn("rounded-full px-3 py-0.5 text-[13px] font-bold", scoreTone(r.score))}>{r.score.toFixed(1)}</span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-sky-soft">
                          <div
                            className={cn("h-2 rounded-full", r.score < 6.5 ? "bg-coral" : "bg-sky-deep")}
                            style={{ width: `${r.score * 10}%` }}
                          />
                        </div>
                        {r.evidence && <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{r.evidence}</p>}
                      </div>
                    ))}
                  </div>
                  {round.companyId !== "general" && <p className="mt-5 text-[12px] text-subtle">{NOT_AFFILIATED(round.companyName)}</p>}
                </div>
              )}
            </>
          )}

          {/* questions */}
          <div className="relative mt-12 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[26px]">Question by question</h2>
            <p className="text-[13px] text-subtle">
              {rows.length} {isVoice ? "discussed" : "questions"}
              {notCovered > 0 && ` · ${notCovered} not reached`} · tap to expand
            </p>
          </div>
          <div className="relative mt-5 space-y-3">
            {rows.map((idx, n) => {
              const q = interview.questions[idx];
              const f = byIndex.get(idx);
              const expanded = open === idx;
              const answer = isVoice ? f?.answerSummary : interview.answers?.find((a) => a.questionIndex === idx)?.answer;
              return (
                <div key={idx} className="break-inside-avoid rounded-[24px] border border-line bg-card shadow-lift">
                  <button
                    onClick={() => setOpen(expanded ? null : idx)}
                    className="flex w-full items-center gap-4 p-5 text-left"
                    aria-expanded={expanded}
                  >
                    <span
                      className={cn(
                        "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
                        expanded ? "bg-primary text-primary-foreground" : "bg-sky-soft text-sky-ink"
                      )}
                    >
                      {isVoice ? n + 1 : idx + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{q?.question}</span>
                      <span className="mt-0.5 block text-[12.5px] text-subtle">
                        {phaseForQuestion(round, idx)?.title ?? <span className="capitalize">{q?.type}</span>} · <span className="capitalize">{q?.difficulty}</span>
                      </span>
                    </span>
                    {f && (
                      <span className={cn("rounded-full px-3 py-1 text-[14px] font-bold", scoreTone(f.rating))}>{f.rating}</span>
                    )}
                    <ChevronDown className={cn("size-5 shrink-0 text-subtle transition print:hidden", expanded && "rotate-180")} />
                  </button>
                  <div className={cn("grid gap-6 px-5 pb-6 md:grid-cols-2", !expanded && "hidden print:grid")}>
                    <div>
                      <p className="font-mono text-[10.5px] tracking-[0.15em] text-subtle">{isVoice ? "WHAT YOU SAID" : "YOUR ANSWER"}</p>
                      <p className="mt-2 text-[14.5px] leading-relaxed whitespace-pre-wrap text-muted-foreground">
                        {answer?.trim() ? (isVoice ? `“${answer.trim()}”` : answer) : "No answer given."}
                      </p>
                    </div>
                    {f && (
                      <StickyNote label="FEEDBACK" tilt={-1}>
                        {f.feedback}
                      </StickyNote>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {isVoice && (interview.transcript?.length ?? 0) > 0 && (
            <details className="relative mt-8 rounded-[24px] border border-line bg-card p-6 print:hidden">
              <summary className="cursor-pointer font-display text-lg">Full transcript</summary>
              <div className="mt-4 space-y-3 text-[14px]">
                {interview.transcript!.map((t, i) => (
                  <p key={i}>
                    <span className={cn("font-semibold", t.role === "candidate" ? "text-sky-ink" : "text-coral")}>
                      {t.role === "candidate" ? "You" : "Interviewer"}:
                    </span>{" "}
                    <span className="text-muted-foreground">{t.text}</span>
                  </p>
                ))}
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
}
