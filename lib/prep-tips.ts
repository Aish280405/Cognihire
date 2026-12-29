import type { Interview } from "@/lib/interview-stats";

// Personal prep tips built from the candidate's own feedback reports. No AI call:
// everything comes from reports already saved on their interviews.

type SkillKey = "clarity" | "depth" | "structure" | "communication";

const SKILL_TIPS: Record<SkillKey, { label: string; tips: string[] }> = {
  clarity: {
    label: "Clarity",
    tips: [
      "Lead with your answer in one sentence, then explain. “I chose Postgres because…” beats a long build-up.",
      "Avoid stacking acronyms. Say the full idea once, then use the short form.",
      "After a long answer, add a one-line summary: “So in short, …”",
    ],
  },
  depth: {
    label: "Depth",
    tips: [
      "For each project on your resume, prepare the hardest technical decision you made and why.",
      "Practice the “why, then why again” habit: explain the reason behind your reason.",
      "Mention trade-offs out loud: what you gave up, and when you’d choose differently.",
    ],
  },
  structure: {
    label: "Structure",
    tips: [
      "Use STAR for stories: Situation (1 line), Task (1 line), Action (most of it), Result (with a number).",
      "Signpost technical answers: “First I’d clarify the inputs, then try a brute force, then optimise.”",
      "Keep the Situation short. Interviewers care most about what you did and what changed.",
    ],
  },
  communication: {
    label: "Communication",
    tips: [
      "Pause instead of saying “um”. A two-second silence sounds more confident than filler words.",
      "Think out loud on hard questions, so the interviewer can follow and help.",
      "Record one answer on your phone and listen back. It’s the fastest way to hear your habits.",
    ],
  },
};

export const GENERAL_TIPS = [
  "Prepare five STAR stories that cover teamwork, conflict, failure, ownership and a big win. Most behavioral questions map to one of them.",
  "Re-read the job description the night before and match each requirement to one example from your resume.",
  "Have two thoughtful questions ready for the end, like “What does success look like in the first 90 days?”",
  "Put a number in every result you mention: time saved, users reached, bugs fixed, marks improved.",
  "Practice your “tell me about yourself” in under 90 seconds: who you are, what you’ve done, why this role.",
  "For technical problems, clarify the question and state your assumptions before you start solving.",
  "It’s fine to say “Let me think for a moment.” A short pause beats a rushed answer.",
  "Know your resume cold. Anything on it is fair game, so be ready to go deep on every line.",
];

export type PrepTips = {
  hasData: boolean;
  focus: { key: SkillKey; label: string; average: number; tips: string[] } | null;
  recentFixes: { text: string; from: string; interviewId: string }[];
  weakCompetency: { label: string; company: string; score: number; evidence?: string } | null;
  tipOfTheDay: string;
};

export function buildPrepTips(interviews: Interview[], now = new Date()): PrepTips {
  const reported = interviews
    .filter((i) => i.status === "completed" && i.report)
    .sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt));
  const recent = reported.slice(0, 6);

  // Weakest skill, averaged over the last 6 reports.
  let focus: PrepTips["focus"] = null;
  if (recent.length) {
    const keys = Object.keys(SKILL_TIPS) as SkillKey[];
    const averages = keys.map((k) => ({
      key: k,
      average: recent.reduce((s, i) => s + i.report!.skills[k], 0) / recent.length,
    }));
    const weakest = averages.sort((a, b) => a.average - b.average)[0];
    focus = { key: weakest.key, label: SKILL_TIPS[weakest.key].label, average: Math.round(weakest.average * 10) / 10, tips: SKILL_TIPS[weakest.key].tips };
  }

  // "Work on next" items from the latest 3 reports, without repeats.
  const seen = new Set<string>();
  const recentFixes: PrepTips["recentFixes"] = [];
  for (const i of reported.slice(0, 3)) {
    for (const text of i.report!.improvements) {
      const k = text.toLowerCase().trim();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      recentFixes.push({ text, from: i.jobTitle || i.round?.roundName || "Mock interview", interviewId: i._id });
      if (recentFixes.length >= 4) break;
    }
    if (recentFixes.length >= 4) break;
  }

  // Lowest-scoring company competency across recent company rounds.
  let weakCompetency: PrepTips["weakCompetency"] = null;
  for (const i of recent) {
    if (!i.round || i.round.companyId === "general") continue;
    for (const r of i.report!.rubric ?? []) {
      if (r.score < 7 && (!weakCompetency || r.score < weakCompetency.score)) {
        weakCompetency = { label: r.label, company: i.round.companyName, score: r.score, evidence: r.evidence || undefined };
      }
    }
  }

  // Changes once a day.
  const day = Math.floor(now.getTime() / 86_400_000);
  return {
    hasData: reported.length > 0,
    focus,
    recentFixes,
    weakCompetency,
    tipOfTheDay: GENERAL_TIPS[day % GENERAL_TIPS.length],
  };
}
