// Phase timing for company rounds. All times are seconds from the start of the round.

export type RoundPhase = {
  id: string;
  kind: string; // "intro" | "core" | "wrapup"
  title: string;
  minutes: number;
  focus: string;
  rubricId?: string;
  questionIndexes: number[];
};

export type ScheduledPhase = { index: number; startSec: number; endSec: number };

export function computeSchedule(phases: RoundPhase[]): ScheduledPhase[] {
  let t = 0;
  return phases.map((p, index) => {
    const startSec = t;
    t += p.minutes * 60;
    return { index, startSec, endSec: t };
  });
}

/** Index of the phase running at `sec` (the last phase once time is up). */
export function phaseAt(schedule: ScheduledPhase[], sec: number): number {
  const found = schedule.find((s) => sec >= s.startSec && sec < s.endSec);
  return found ? found.index : Math.max(0, schedule.length - 1);
}

/** Phases that start after `usedSec`, with the delay from now until each starts. */
export function upcomingBoundaries(schedule: ScheduledPhase[], usedSec: number) {
  return schedule
    .filter((s) => s.startSec > usedSec)
    .map((s) => ({ index: s.index, delaySec: s.startSec - usedSec }));
}
