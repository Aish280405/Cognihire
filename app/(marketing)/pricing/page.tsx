import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Check, Coins, Infinity as InfinityIcon, Keyboard, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Glow } from "@/components/brand/Glow";
import {
  CHECKOUT_READY,
  CREDIT_EXAMPLES,
  CREDIT_MINUTES,
  type Region,
  formatPrice,
  getPlans,
  pricePerCredit,
  regionForCountry,
} from "@/lib/plans";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free. Buy credits when you need them: 1 credit = 15 minutes of voice interview. No subscription.",
};

const FAQ = [
  {
    q: "What is a credit?",
    a: `One credit is ${CREDIT_MINUTES} minutes of voice interview. You pick the length when you set up a round, and you can see its cost before you start: 15 minutes is 1 credit, 30 minutes is 2, and 60 minutes is 4.`,
  },
  {
    q: "Do text interviews use credits?",
    a: "No. Text interviews come with each pack instead: 10 with Starter, 25 with Prep pack, and unlimited with Placement season. Like credits, they never expire. The free plan includes 2 text interviews every month.",
  },
  {
    q: "Do credits expire?",
    a: "No. Use them whenever your next interview comes up.",
  },
  {
    q: "What if my connection drops during a round?",
    a: "You can rejoin within 10 minutes and carry on where you left off, in the same round. Rejoining doesn’t use extra credits.",
  },
  {
    q: "Is this a subscription?",
    a: "No. You pay once for a pack. There’s nothing to cancel.",
  },
];

export default async function PricingPage() {
  // The currency follows the visitor's country only. There is deliberately no manual switch.
  const h = await headers();
  const country = h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry");
  const region: Region = regionForCountry(country);
  const plans = getPlans(region);

  return (
    <>
      <section className="relative mx-auto max-w-4xl px-5 pt-10 pb-14 text-center sm:px-8">
        <Glow color="butter" className="top-0 left-1/3 size-72" />
        <Glow color="sky" className="top-16 right-1/4 size-64" />
        <p className="relative font-mono text-xs tracking-[0.2em] text-coral">PRICING</p>
        <h1 className="font-display relative mt-4 text-[42px] leading-[1.05] sm:text-6xl">
          Pay per interview, <em className="text-sky-ink">not per month.</em>
        </h1>
        <p className="relative mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
          Start free. When you need more, buy credits once and use them whenever you like. No subscription.
        </p>
        {!CHECKOUT_READY && (
          <p className="relative mx-auto mt-6 inline-flex rounded-full bg-sky-soft px-4 py-2 text-[13.5px] font-medium text-sky-ink">
            Credit packs are coming soon. Everything is free during early access.
          </p>
        )}
      </section>

      {/* HOW CREDITS WORK */}
      <section className="px-3 sm:px-5">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-sky-soft px-5 py-12 sm:px-12">
          <Glow color="sky" className="-bottom-24 -left-16 size-80" />
          <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.4fr] lg:items-center">
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-sky-ink">HOW CREDITS WORK</p>
              <h2 className="font-display mt-3 text-4xl leading-tight">
                1 credit = <em className="text-coral">{CREDIT_MINUTES} minutes</em> of voice interview.
              </h2>
              <ul className="mt-6 space-y-3 text-[15px]">
                {[
                  { icon: Keyboard, text: "Text interviews don’t use credits." },
                  { icon: InfinityIcon, text: "Credits never expire." },
                  { icon: RotateCcw, text: "Rejoin a dropped round at no extra cost." },
                ].map((t) => (
                  <li key={t.text} className="flex items-center gap-3">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-card text-sky-ink">
                      <t.icon className="size-4" />
                    </span>
                    {t.text}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {CREDIT_EXAMPLES.map((e) => (
                <div key={e.minutes} className="rounded-[28px] bg-card p-6 shadow-lift">
                  <p className="font-mono text-[11px] tracking-[0.15em] text-subtle">{e.label.toUpperCase()}</p>
                  <p className="font-display mt-3 text-4xl">
                    {e.minutes}
                    <span className="ml-1 text-lg text-subtle">min</span>
                  </p>
                  <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1 text-[13px] font-semibold text-coral-ink">
                    <Coins className="size-3.5" />
                    {e.credits} {e.credits === 1 ? "credit" : "credits"}
                  </p>
                  <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">{e.example}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PLANS */}
      <section className="mx-auto mt-16 max-w-6xl px-5 sm:px-8">
        <h2 className="font-display text-center text-4xl">Pick a pack</h2>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-[32px] border bg-card p-6 shadow-lift",
                p.highlight ? "border-2 border-sky-deep lg:-translate-y-3" : "border-line"
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3.5 left-6 rounded-full bg-sky-deep px-3 py-1 text-[11px] font-bold tracking-wider text-white">
                  MOST POPULAR
                </span>
              )}
              <h3 className="font-display text-2xl">{p.name}</h3>
              <p className="mt-1 text-[14px] text-muted-foreground">{p.tagline}</p>
              <p className="mt-6 flex items-baseline gap-2">
                <span className="font-display text-[44px] leading-none">{formatPrice(p.price, region)}</span>
                <span className="text-[13.5px] text-subtle">{p.credits ? "one-time" : "forever"}</span>
              </p>
              <p className="mt-2 h-5 text-[13px] text-sky-ink">
                {p.credits ? `${p.credits} credits · ${formatPrice(pricePerCredit(p, region), region)} per credit` : ""}
              </p>
              <ul className="mt-5 flex-1 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-3 text-[14px]">
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-sky-soft text-sky-ink">
                      <Check className="size-3.5" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                {p.id === "free" ? (
                  <Button asChild className="w-full" variant="outline">
                    <Link href="/dashboard">{p.cta}</Link>
                  </Button>
                ) : CHECKOUT_READY ? (
                  <Button asChild className="w-full" variant={p.highlight ? "sky" : "default"}>
                    <Link href={`/checkout?plan=${p.id}`}>{p.cta}</Link>
                  </Button>
                ) : (
                  <Button className="w-full" variant={p.highlight ? "sky" : "default"} disabled>
                    Coming soon
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-3xl px-5 pb-16 sm:px-8">
        <h2 className="font-display text-center text-3xl">Good to know</h2>
        <div className="mt-6 space-y-3">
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
    </>
  );
}
