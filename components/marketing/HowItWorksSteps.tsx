import { Orb } from "@/components/brand/Orb";
import { ScoreRing } from "@/components/brand/ScoreRing";

const STEPS = [
  {
    n: "01",
    title: "Drop in your resume",
    body: "We read it and plan questions that fit your experience and the role you want.",
  },
  {
    n: "02",
    title: "Talk it through",
    body: "A voice interviewer asks, listens, and follows up like the real one. Or type, if you prefer.",
  },
  {
    n: "03",
    title: "See what to fix",
    body: "A rating for every answer, a skill breakdown, and the one thing to change next time.",
  },
];

function ResumeArt() {
  return (
    <div className="relative flex h-full items-center justify-center bg-coral-soft">
      <div className="absolute h-28 w-24 rotate-6 rounded-md border border-[#F1DCD2] bg-white dark:border-line dark:bg-card" />
      <div className="relative h-28 w-24 -rotate-3 rounded-md border border-border bg-white p-3 shadow-lift dark:bg-card">
        <div className="h-1.5 w-11 rounded-full bg-ink dark:bg-foreground" />
        <div className="mt-3 h-1 w-16 rounded-full bg-border" />
        <div className="mt-1.5 h-1 w-14 rounded-full bg-border" />
        <div className="mt-3 h-1.5 w-8 rounded-full bg-peach" />
        <div className="mt-2 h-1 w-16 rounded-full bg-border" />
        <div className="mt-1.5 h-1 w-12 rounded-full bg-border" />
      </div>
      <span className="absolute right-6 bottom-5 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-paper dark:bg-paper dark:text-ink">
        10 questions
      </span>
      <svg viewBox="0 0 24 24" className="absolute top-5 right-10 size-6 text-coral" fill="currentColor" aria-hidden="true">
        <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" />
      </svg>
    </div>
  );
}

function TalkArt() {
  return (
    <div className="flex h-full items-center justify-between gap-2 bg-sky px-5 dark:bg-sky-soft">
      <Orb size={44} halo="sky" state="listening" />
      <div className="flex flex-col items-end gap-2">
        <span className="rounded-full bg-white px-3.5 py-2 text-[12.5px] text-ink shadow-lift">Why that approach?</span>
        <span className="rounded-full bg-ink px-3.5 py-2 text-[12.5px] text-paper">Because it let us…</span>
      </div>
    </div>
  );
}

function ReportArt() {
  const bars = [
    { label: "Clarity", w: "87%", c: "bg-ink dark:bg-foreground" },
    { label: "Depth", w: "76%", c: "bg-sky-deep" },
    { label: "Structure", w: "60%", c: "bg-coral" },
  ];
  return (
    <div className="flex h-full items-center gap-5 bg-butter-soft px-6">
      <ScoreRing score={8.2} size={84} stroke={10} track="#F5E7B5" />
      <div className="flex flex-1 flex-col gap-2.5">
        {bars.map((b) => (
          <div key={b.label}>
            <p className="text-[11.5px] text-muted-foreground">{b.label}</p>
            <div className="mt-1 h-1.5 rounded-full bg-[#F5E7B5] dark:bg-line">
              <div className={`h-1.5 rounded-full ${b.c}`} style={{ width: b.w }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const ART = [ResumeArt, TalkArt, ReportArt];

export function HowItWorksSteps() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {STEPS.map((s, i) => {
        const Art = ART[i];
        return (
          <div key={s.n} className="rounded-[28px] border border-line bg-card p-4 shadow-lift">
            <div className="h-36 overflow-hidden rounded-[20px]">
              <Art />
            </div>
            <div className="px-2 pt-5 pb-2">
              <p className="font-mono text-[11px] tracking-[0.15em] text-coral">STEP {s.n}</p>
              <h3 className="font-display mt-1.5 text-[22px]">{s.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
