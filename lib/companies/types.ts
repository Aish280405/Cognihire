export type Minutes = 15 | 30 | 60;

export type RubricItem = {
  id: string;
  label: string;
  description: string;
};

/**
 * One block of time in a round.
 * - intro: greeting plus one warm-up question
 * - core: the main topics; each gets `questions` main questions (follow-ups are left to the interviewer)
 * - wrapup: candidate questions and closing; no generated questions
 * If `title` is omitted on a core slot, the question planner picks a rubric item for it
 * and the phase is titled with that item's label.
 */
export type PhaseSlot = {
  kind: "intro" | "core" | "wrapup";
  minutes: number;
  title?: string;
  focus: string;
  questions: number;
  questionType: "behavioral" | "technical" | "situational";
  rubricId?: string;
};

export type RoundType = {
  id: string;
  name: string;
  description: string;
  lengths: Minutes[];
  /** How this round is run. Given to the question planner and the interviewer. */
  style: string;
  slots: (minutes: Minutes) => PhaseSlot[];
  rubric: RubricItem[];
};

export type Company = {
  id: string;
  name: string;
  /** Tailwind classes for the picker chip, using our palette (no brand logos). */
  chip: string;
  about: string;
  interviewerStyle: string;
  rounds: RoundType[];
};
