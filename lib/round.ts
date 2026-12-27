import type { Doc } from "@/convex/_generated/dataModel";

// Keep in sync with RESUME_WINDOW_MS in convex/voice.ts.
export const RESUME_WINDOW_MS = 10 * 60 * 1000;

type Interview = Doc<"interviews">;
export type Round = NonNullable<Interview["round"]>;

/** True while a dropped or interrupted round can still be rejoined. */
export function canRejoin(i: Interview, now = Date.now()): boolean {
  if (!i.round || i.status !== "in-progress" || !(i.transcript?.length)) return false;
  const last = i.voiceDisconnectedAt ?? i.transcript[i.transcript.length - 1].ts;
  return now - last <= RESUME_WINDOW_MS;
}

/** "Amazon · Leadership Principles · 30 min", or "General · Mixed · 15 min". */
export function roundLabel(round?: Round | null, opts: { minutes?: boolean } = { minutes: true }) {
  if (!round) return null;
  return [round.companyName, round.roundName, opts.minutes ? `${round.minutes} min` : null].filter(Boolean).join(" · ");
}

/** Phase title for each question index, for text mode headers. */
export function phaseForQuestion(round: Round | undefined, index: number) {
  return round?.phases.find((p) => p.questionIndexes.includes(index));
}
