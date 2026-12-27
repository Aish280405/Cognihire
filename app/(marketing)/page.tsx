import Link from "next/link";
import { Check, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Glow } from "@/components/brand/Glow";
import { Orb } from "@/components/brand/Orb";
import { Waveform } from "@/components/brand/Waveform";
import { LiveCallCard } from "@/components/marketing/LiveCallCard";
import { HowItWorksSteps } from "@/components/marketing/HowItWorksSteps";

const ROLES = ["Software Engineer", "Product Manager", "Data Analyst", "Designer", "Consulting", "Marketing"];
const COMPANY_STYLES = ["Amazon", "Microsoft", "Flipkart", "TCS", "Infosys"];

const TRANSCRIPT = [
  { who: "interviewer", label: "INTERVIEWER · 02:14", text: "Tell me about a project you’re proud of." },
  { who: "you", label: "YOU", text: "I built a campus food-ordering app with…" },
  { who: "interviewer", label: "INTERVIEWER · 03:02", text: "What was the hardest bug you hit?", followUp: true },
];

export default function Home() {
  return (
    <>
      {/* HERO */}
      <section className="relative mx-auto max-w-6xl px-5 pt-6 pb-24 sm:px-8 lg:pt-10">
        <Glow color="peach" className="top-10 right-10 size-[420px]" />
        <Glow color="sky" className="top-80 -right-20 size-[320px]" />
        <Glow color="butter" className="top-96 right-1/3 size-[260px]" />

        <div className="relative grid items-center gap-16 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="font-display animate-fade-up mt-4 text-[44px] leading-[1.02] sm:text-6xl lg:text-[70px]" style={{ animationDelay: "80ms" }}>
              Practice the interview before the{" "}
              <em className="marker text-coral">interview.</em>
            </h1>

            <p className="animate-fade-up mt-6 max-w-xl text-[17px] leading-relaxed text-muted-foreground" style={{ animationDelay: "160ms" }}>
              Upload your resume. A friendly AI interviewer asks you real questions out loud, follows up like a person,
              and shows you exactly what to fix before the real thing.
            </p>

            <div className="animate-fade-up mt-9 flex flex-wrap items-center gap-5" style={{ animationDelay: "240ms" }}>
              <Button asChild size="lg">
                <Link href="/dashboard">Start your first interview →</Link>
              </Button>
              <Link href="#voice" className="group flex items-center gap-3 text-[15px] font-semibold">
                <span className="inline-flex size-12 items-center justify-center rounded-full border border-sky bg-sky-soft shadow-lift transition group-hover:scale-105 dark:border-line">
                  <Play className="size-4 translate-x-px fill-coral text-coral" />
                </span>
                See how voice mode works
              </Link>
            </div>

            <ul className="animate-fade-up mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px] text-muted-foreground" style={{ animationDelay: "320ms" }}>
              {["Free to start", "No credit card", "Works on your phone"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="size-4 text-sky-ink" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative pb-10 lg:pb-0">
            <p className="font-display absolute -top-10 left-0 hidden -rotate-6 text-xl text-sky-ink italic lg:block">
              it actually listens ↘
            </p>
            <LiveCallCard />
          </div>
        </div>

        {/* ROLES */}
        <div className="relative mt-24 flex flex-wrap items-center gap-2.5">
          <span className="mr-2 font-mono text-[11.5px] tracking-[0.15em] text-subtle">PRACTICE FOR</span>
          {ROLES.map((r) => (
            <span key={r} className="rounded-full border border-border bg-card px-4 py-2 text-[13.5px]">
              {r}
            </span>
          ))}
          <span className="rounded-full bg-sky px-4 py-2 text-[13.5px] font-semibold text-sky-deep dark:bg-sky-soft dark:text-sky-ink">
            + any role
          </span>
        </div>
        <div className="relative mt-4 flex flex-wrap items-center gap-2.5">
          <span className="mr-2 font-mono text-[11.5px] tracking-[0.15em] text-subtle">ROUNDS IN THE STYLE OF</span>
          {COMPANY_STYLES.map((c) => (
            <span key={c} className="rounded-full border border-border bg-card px-4 py-2 text-[13.5px]">
              {c}
            </span>
          ))}
          <span className="text-[12px] text-subtle">Not affiliated with these companies.</span>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="px-3 sm:px-5">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-sky-soft px-5 py-16 sm:px-12">
          <Glow color="sky" className="-bottom-24 -left-16 size-80" />
          <div className="relative">
            <p className="font-mono text-xs tracking-[0.2em] text-sky-ink">HOW IT WORKS</p>
            <h2 className="font-display mt-3 text-4xl sm:text-[46px]">
              Three steps. <em className="text-sky-ink/70">About twenty minutes.</em>
            </h2>
            <div className="mt-10">
              <HowItWorksSteps />
            </div>
            <div className="mt-10">
              <Button asChild variant="sky">
                <Link href="/how-it-works">Read the full walkthrough →</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* VOICE BAND */}
      <section id="voice" className="mt-6 scroll-mt-6 px-3 sm:px-5">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-ink px-6 py-16 text-[#F3EEE6] sm:px-14">
          <div className="pointer-events-none absolute right-0 bottom-0 size-[460px] rounded-full bg-coral/25 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 size-80 rounded-full bg-[#6FA8E8]/25 blur-[90px]" />

          <div className="relative grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-[#FF8A6B]">VOICE MODE</p>
              <h2 className="font-display mt-3 text-4xl leading-tight sm:text-5xl">
                It talks. It listens.
                <br />
                <em className="text-[#FF8A6B]">It follows up.</em>
              </h2>
              <p className="mt-5 max-w-md text-base leading-relaxed text-[#BDB6C9]">
                Not a list of questions on a screen. A real back-and-forth that asks “why?” when your answer is vague, so
                you practice thinking out loud.
              </p>
              <Button asChild size="lg" className="mt-8 bg-paper text-ink hover:bg-paper/90">
                <Link href="/dashboard">Try a voice interview →</Link>
              </Button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="mb-1 flex items-center gap-3 self-end">
                <span className="text-[12px] text-[#BDB6C9]">Mock interview · live</span>
                <Orb size={22} state="listening" />
              </div>
              {TRANSCRIPT.map((m, i) => (
                <div
                  key={i}
                  className={
                    m.who === "you"
                      ? "max-w-sm self-end rounded-[20px] bg-coral px-5 py-3.5 text-white"
                      : "max-w-sm rounded-[20px] bg-white/8 px-5 py-3.5"
                  }
                >
                  <p className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#FF8A6B]">
                    <span className={m.who === "you" ? "text-white/80" : ""}>{m.label}</span>
                    {m.followUp && (
                      <span className="rounded-full bg-sky px-2 py-0.5 text-[10px] font-bold tracking-normal text-sky-deep">
                        ↺ follow-up
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-[14.5px]">{m.text}</p>
                </div>
              ))}
              <div className="flex items-center gap-3 self-end rounded-[20px] bg-[#3B2523] px-5 py-3">
                <span className="text-[11px] font-bold tracking-wider whitespace-nowrap text-peach">YOU · SPEAKING</span>
                <Waveform bars={10} maxHeight={20} barClassName="bg-[#FF8A6B]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative mx-auto max-w-6xl px-5 py-28 text-center sm:px-8">
        <Glow color="butter" className="top-10 left-1/2 size-[420px] -translate-x-1/2" />
        <Glow color="sky" className="top-24 left-1/4 size-64" />
        <Glow color="peach" className="top-16 right-1/4 size-56" />
        <h2 className="font-display relative text-[44px] leading-[1.05] sm:text-6xl">
          Your next interview
          <br />
          <em className="text-coral">won’t be your first.</em>
        </h2>
        <Button asChild size="lg" className="relative mt-10">
          <Link href="/dashboard">Start practicing free →</Link>
        </Button>
        <p className="relative mt-5 text-[13.5px] text-muted-foreground">Free to start · No credit card · Works on your phone</p>
      </section>
    </>
  );
}
