"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { phaseForQuestion, roundLabel, type Round } from "@/lib/round";
import { cn } from "@/lib/utils";

type Question = { question: string; type: string; difficulty: string };

const TYPE_TINT: Record<string, string> = {
  behavioral: "bg-coral-soft text-coral-ink",
  technical: "bg-sky-soft text-sky-ink",
  situational: "bg-butter text-[#8A6D1F]",
};

export default function TextInterview({
  interviewId,
  jobTitle,
  questions,
  round,
  onCancel,
}: {
  interviewId: string;
  jobTitle?: string;
  questions: Question[];
  round?: Round;
  onCancel: () => void;
}) {
  const storageKey = `cognihire:answers:${interviewId}`;
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startedAt = useRef(Date.now());
  const submitAnswers = useMutation(api.interviews.submitAnswers);

  // Restore a draft so a refresh doesn't lose typed answers.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved && Array.isArray(saved.answers)) {
        setAnswers(saved.answers);
        if (typeof saved.startedAt === "number") startedAt.current = saved.startedAt;
      }
    } catch {
      /* ignore bad drafts */
    }
  }, [storageKey]);

  const update = (value: string) => {
    const next = [...answers];
    next[current] = value;
    setAnswers(next);
    localStorage.setItem(storageKey, JSON.stringify({ answers: next, startedAt: startedAt.current }));
  };

  const total = questions.length;
  const answered = answers.filter((a) => a?.trim()).length;
  const q = questions[current];

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await submitAnswers({
        interviewId: interviewId as Id<"interviews">,
        answers: questions.map((_, i) => ({ questionIndex: i, answer: answers[i] ?? "" })),
        durationSec: (Date.now() - startedAt.current) / 1000,
      });
      localStorage.removeItem(storageKey);
    } catch (e) {
      console.error(e);
      // Out of text interviews (ConvexError from billing); otherwise a generic message.
      const message = e instanceof ConvexError ? (e.data as { message?: string })?.message : null;
      setError(message ?? "We couldn’t submit your answers. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={onCancel} className="flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Choose a different mode
      </button>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-sky-ink uppercase">
            {round ? `${roundLabel(round, { minutes: false })} · Text` : "Text interview"}
          </p>
          <h1 className="font-display mt-1 text-3xl">{jobTitle || "Mock interview"}</h1>
        </div>
        <p className="text-[13px] text-subtle">
          {answered}/{total} answered
        </p>
      </div>

      <div className="mt-5 flex gap-1.5">
        {questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            aria-label={`Go to question ${i + 1}`}
            className={cn(
              "h-2 flex-1 rounded-full transition",
              i === current ? "bg-coral" : answers[i]?.trim() ? "bg-sky-deep" : "bg-border"
            )}
          />
        ))}
      </div>

      <div className="mt-8 rounded-[32px] border border-line bg-card p-6 shadow-lift sm:p-8">
        {phaseForQuestion(round, current) && (
          <p className="font-display mb-3 text-lg text-coral italic">{phaseForQuestion(round, current)!.title}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] tracking-[0.15em] text-subtle">
            QUESTION {current + 1} OF {total}
          </span>
          <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold capitalize", TYPE_TINT[q.type] ?? "bg-accent")}>
            {q.type}
          </span>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[12px] capitalize text-muted-foreground">{q.difficulty}</span>
        </div>
        <h2 className="font-display mt-4 text-[26px] leading-snug">{q.question}</h2>
        <Textarea
          key={current}
          autoFocus
          placeholder="Type your answer here. Aim for 4–6 sentences, with a concrete example."
          className="mt-6 min-h-52"
          value={answers[current] ?? ""}
          maxLength={6000}
          onChange={(e) => update(e.target.value)}
        />
        <p className="mt-2 text-right text-[12px] text-subtle">{(answers[current] ?? "").trim().split(/\s+/).filter(Boolean).length} words</p>
      </div>

      {error && <p className="mt-4 rounded-2xl bg-coral-soft px-4 py-3 text-[14px] text-coral-ink">{error}</p>}

      <div className="mt-6 flex items-center justify-between">
        <Button variant="outline" onClick={() => setCurrent((c) => c - 1)} disabled={current === 0 || submitting}>
          ← Previous
        </Button>
        {current === total - 1 ? (
          <Button variant="coral" onClick={submit} disabled={submitting}>
            {submitting ? "Submitting…" : "Submit interview →"}
          </Button>
        ) : (
          <Button onClick={() => setCurrent((c) => c + 1)}>Next →</Button>
        )}
      </div>
    </div>
  );
}
