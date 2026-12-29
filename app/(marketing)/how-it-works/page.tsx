import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Headphones, Mic, MessageSquareText, Repeat2, Sparkles, Volume2, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Glow } from "@/components/brand/Glow";
import { StickyNote } from "@/components/brand/StickyNote";

export const metadata: Metadata = {
  title: "How it works",
  description: "From resume to feedback report in as little as fifteen minutes. Here's exactly what happens in a Cognihire mock interview.",
};

const STEPS = [
  {
    icon: FileText,
    tint: "bg-coral-soft text-coral-ink",
    title: "Upload your resume",
    body: [
      "Drop in a PDF of your resume (up to 5 MB). Add the job title, and paste the job description if you have one. The more context, the sharper the questions.",
      "Then pick a general interview, or a round in the style of Amazon, Microsoft, Flipkart, TCS or Infosys, and a length of 15, 30 or 60 minutes. We plan the round in timed parts, with questions built from your resume.",
    ],
    note: "Your resume file isn’t stored. It’s only used to plan your questions, and just the questions are saved.",
  },
  {
    icon: MessageSquareText,
    tint: "bg-sky-soft text-sky-ink",
    title: "Choose voice or text",
    body: [
      "Voice: talk with the AI interviewer right in your browser, like a video call without the video.",
      "Text: type your answers one question at a time, at your own pace. Good for a quiet library or a first run.",
    ],
  },
  {
    icon: Mic,
    tint: "bg-butter-soft text-butter-ink",
    title: "Have the interview",
    body: [
      "The interviewer greets you, asks one question at a time, and listens. If an answer is vague, it follows up, just like a real interviewer would.",
      "A voice session lasts as long as the round you picked. Ask it to repeat a question anytime, or tap Repeat. If your connection drops in a company round, you can rejoin within 10 minutes and carry on.",
    ],
  },
  {
    icon: Sparkles,
    tint: "bg-sage-soft text-sage-ink",
    title: "Get your report",
    body: [
      "An overall score out of 10, a breakdown by skill (clarity, depth, structure, communication), what went well, and what to work on next.",
      "Every answer gets its own rating and one concrete fix. Company rounds also score each competency the round tested, with a practice verdict. Download it as a PDF, or practice again with the same questions.",
    ],
  },
];

const QUESTION_TYPES = [
  { type: "Behavioral", example: "Tell me about a time you disagreed with a teammate. What did you do?", tint: "bg-coral-soft text-coral-ink" },
  { type: "Technical", example: "How would you design a rate limiter for an API?", tint: "bg-sky-soft text-sky-ink" },
  { type: "Situational", example: "What would you do if you were about to miss a deadline?", tint: "bg-butter-soft text-butter-ink" },
];

const TIPS = [
  { icon: Headphones, title: "Use headphones", body: "Stops the interviewer hearing itself and cutting you off." },
  { icon: Volume2, title: "Find a quiet spot", body: "Less background noise means a more accurate transcript." },
  { icon: Wifi, title: "Use Chrome, Edge or Safari", body: "On a laptop or phone. A steady connection helps most." },
  { icon: Repeat2, title: "It’s fine to pause", body: "Take a breath before you answer. The interviewer waits." },
];

const FAQ = [
  {
    q: "Is it free?",
    a: "Yes, you can start for free. For more voice practice, you’ll buy credits once (1 credit = 15 minutes), with no subscription. Credit packs are coming soon. See the pricing page for details.",
  },
  {
    q: "Which roles does it work for?",
    a: "Any role. It works best when you add the job title and paste the job description, because the questions get more specific.",
  },
  {
    q: "Are company rounds real questions from those companies?",
    a: "No. Cognihire isn’t affiliated with any of these companies. Rounds follow the publicly known style of their interviews, like Amazon’s Leadership Principles, with questions written for your resume.",
  },
  {
    q: "What happens to my resume?",
    a: "It’s only used to plan your questions, and the file itself isn’t stored. We save the questions, your answers or transcript, and your feedback so you can see them later.",
  },
  {
    q: "How is my score worked out?",
    a: "An AI reviews each answer the way a good interviewer would: is it clear, specific, well structured and relevant? Treat scores as practice guidance, not a prediction of a real interview result.",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes. Voice and text interviews both work in a mobile browser. Use headphones for voice.",
  },
  {
    q: "Which languages are supported?",
    a: "English for now.",
  },
  {
    q: "Can I redo an interview?",
    a: "Yes. From your report, tap Practice again to start a new session with the same questions and compare your scores.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <section className="relative mx-auto max-w-4xl px-5 pt-10 pb-16 text-center sm:px-8">
        <Glow color="sky" className="top-0 left-1/4 size-72" />
        <Glow color="butter" className="top-10 right-1/4 size-64" />
        <p className="relative font-mono text-xs tracking-[0.2em] text-coral">HOW IT WORKS</p>
        <h1 className="font-display relative mt-4 text-[42px] leading-[1.05] sm:text-6xl">
          From resume to report in <em className="marker text-coral">as little as fifteen minutes.</em>
        </h1>
        <p className="relative mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">
          Here’s exactly what happens in a Cognihire mock interview, what you’ll be asked, and how to get the most out of it.
        </p>
      </section>

      {/* STEPS */}
      <section className="mx-auto max-w-4xl px-5 sm:px-8">
        <ol className="relative space-y-6 before:absolute before:top-6 before:bottom-6 before:left-[27px] before:w-px before:bg-border sm:before:left-[31px]">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex gap-5 sm:gap-7">
              <div className={`relative z-10 inline-flex size-14 shrink-0 items-center justify-center rounded-2xl sm:size-16 ${s.tint}`}>
                <s.icon className="size-6" />
              </div>
              <div className="flex-1 rounded-[28px] border border-line bg-card p-6 shadow-lift sm:p-7">
                <p className="font-mono text-[11px] tracking-[0.15em] text-subtle">STEP 0{i + 1}</p>
                <h2 className="font-display mt-1 text-2xl">{s.title}</h2>
                {s.body.map((p) => (
                  <p key={p} className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                    {p}
                  </p>
                ))}
                {s.note && (
                  <p className="mt-4 rounded-2xl bg-sky-soft px-4 py-3 text-[13.5px] leading-relaxed text-sky-ink">{s.note}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* QUESTION TYPES */}
      <section className="mx-auto mt-24 max-w-6xl px-5 sm:px-8">
        <p className="font-mono text-xs tracking-[0.2em] text-sky-ink">WHAT YOU’LL BE ASKED</p>
        <h2 className="font-display mt-3 text-4xl">A real mix, like the real thing.</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {QUESTION_TYPES.map((q, i) => (
            <div key={q.type} className="rounded-[28px] border border-line bg-card p-6 shadow-lift">
              <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${q.tint}`}>{q.type}</span>
              <p className="font-display mt-5 text-xl leading-snug">“{q.example}”</p>
              <p className="mt-4 text-[13px] text-subtle">Example question {i + 1}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TIPS */}
      <section className="mt-24 px-3 sm:px-5">
        <div className="relative mx-auto grid max-w-[1180px] gap-10 overflow-hidden rounded-[40px] bg-butter-soft px-6 py-14 sm:px-12 lg:grid-cols-[1fr_1.4fr]">
          <Glow color="butter" className="-top-10 -left-10 size-72" />
          <div className="relative">
            <p className="font-mono text-xs tracking-[0.2em] text-butter-ink">BEFORE YOU START</p>
            <h2 className="font-display mt-3 text-4xl">Tips for a great voice session</h2>
            <div className="mt-8 max-w-xs">
              <StickyNote label="STORY TIP" tilt={-2}>
                Use <b>STAR</b> for stories: Situation, Task, Action, Result. End with a number if you can.
              </StickyNote>
            </div>
          </div>
          <div className="relative grid gap-4 sm:grid-cols-2">
            {TIPS.map((t) => (
              <div key={t.title} className="rounded-3xl bg-card p-5 shadow-lift">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-sky-soft text-sky-ink">
                  <t.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold">{t.title}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{t.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto mt-24 max-w-3xl px-5 sm:px-8">
        <h2 className="font-display text-center text-4xl">Questions, answered</h2>
        <div className="mt-8 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-3xl border border-line bg-card px-6 py-5 shadow-lift">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold">
                {f.q}
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-soft text-sky-ink transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-24 text-center sm:px-8">
        <h2 className="font-display text-4xl sm:text-5xl">
          Ready when <em className="text-coral">you</em> are.
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/dashboard">Start your first interview →</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/pricing">See pricing</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
