import type { Doc } from "@/convex/_generated/dataModel";

export type Interview = Doc<"interviews">;

/** Overall score for an interview: the AI report score, else the average per-answer rating. */
export function interviewScore(i: Interview): number | null {
  if (i.report) return i.report.overall;
  const ratings = (i.feedback ?? []).map((f) => f.rating);
  if (!ratings.length) return null;
  return Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10;
}

export function verdict(score: number | null): string | null {
  if (score == null) return null;
  if (score >= 8) return "Interview-ready";
  if (score >= 6) return "Almost there";
  return "Keep practicing";
}

/** Tailwind classes for a score chip: sage for strong, butter for okay, coral for weak. */
export function scoreTone(score: number) {
  if (score >= 8) return "bg-sage-soft text-sage-ink";
  if (score >= 6) return "bg-butter text-[#8A6D1F]";
  return "bg-coral-soft text-coral-ink";
}

const finishedAt = (i: Interview) => i.completedAt ?? i.createdAt;

function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Consecutive days (ending today or yesterday) with at least one completed interview. */
export function dayStreak(completed: Interview[], now = Date.now()): number {
  const days = new Set(completed.map((i) => dayKey(finishedAt(i))));
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(dayKey(cursor.getTime()))) return 0;
  }
  let streak = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function dashboardStats(all: Interview[], now = Date.now()) {
  const completed = all
    .filter((i) => i.status === "completed")
    .sort((a, b) => finishedAt(a) - finishedAt(b));
  const scored = completed
    .map((i) => ({ i, score: interviewScore(i) }))
    .filter((x): x is { i: Interview; score: number } => x.score != null);

  const recent = scored.slice(-6).map((x) => x.score);
  const avg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : null;

  // Trend: average of the latest 3 vs the 3 before them.
  let trend: number | null = null;
  if (scored.length >= 2) {
    const last = scored.slice(-3).map((x) => x.score);
    const prev = scored.slice(-6, -3).map((x) => x.score);
    const base = prev.length ? prev : scored.slice(0, -1).slice(-3).map((x) => x.score);
    const mean = (a: number[]) => a.reduce((s, n) => s + n, 0) / a.length;
    trend = Math.round((mean(last) - mean(base)) * 10) / 10;
  }

  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  return {
    completedCount: completed.length,
    thisWeek: completed.filter((i) => finishedAt(i) >= weekAgo).length,
    minutes: Math.round(completed.reduce((s, i) => s + (i.durationSec ?? 0), 0) / 60),
    best: scored.length ? Math.max(...scored.map((x) => x.score)) : null,
    average: avg == null ? null : Math.round(avg * 10) / 10,
    trend,
    sparkline: recent,
    streak: dayStreak(completed, now),
  };
}

export function formatDuration(sec?: number) {
  if (!sec) return null;
  const m = Math.max(1, Math.round(sec / 60));
  return `${m} min`;
}

export function formatDate(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "Today";
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
