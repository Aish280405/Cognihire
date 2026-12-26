import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Glow } from "@/components/brand/Glow";
import { CHECKOUT_READY, PLANS, formatPrice } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free. Upgrade when you're in an active job hunt.",
};

const FAQ = [
  {
    q: "What counts as a voice interview?",
    a: "One session with the voice interviewer, up to 20 minutes. Text interviews are counted separately.",
  },
  {
    q: "Can I cancel Pro?",
    a: "Yes, anytime.",
  },
  {
    q: "Do interview packs expire?",
    a: "No. Use them whenever your next interview comes up.",
  },
];

export default function PricingPage() {
  return (
    <>
      <section className="relative mx-auto max-w-4xl px-5 pt-10 pb-14 text-center sm:px-8">
        <Glow color="butter" className="top-0 left-1/3 size-72" />
        <Glow color="sky" className="top-16 right-1/4 size-64" />
        <p className="relative font-mono text-xs tracking-[0.2em] text-coral">PRICING</p>
        <h1 className="font-display relative mt-4 text-[42px] leading-[1.05] sm:text-6xl">
          Start free. <em className="text-sky-ink">Upgrade when it counts.</em>
        </h1>
        <p className="relative mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-muted-foreground">
          Practice as much as you need while you job hunt. No surprise charges.
        </p>
        {!CHECKOUT_READY && (
          <p className="relative mx-auto mt-6 inline-flex rounded-full bg-sky-soft px-4 py-2 text-[13.5px] font-medium text-sky-ink">
            Paid plans are coming soon. Everything is free during early access.
          </p>
        )}
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-5 sm:px-8 lg:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.id}
            className={cn(
              "relative flex flex-col rounded-[32px] border bg-card p-7 shadow-lift",
              p.highlight ? "border-2 border-sky-deep lg:-translate-y-3" : "border-line"
            )}
          >
            {p.highlight && (
              <span className="absolute -top-3.5 left-7 rounded-full bg-sky-deep px-3 py-1 text-[11px] font-bold tracking-wider text-white">
                MOST POPULAR
              </span>
            )}
            <h2 className="font-display text-2xl">{p.name}</h2>
            <p className="mt-1 text-[14px] text-muted-foreground">{p.tagline}</p>
            <p className="mt-6 flex items-baseline gap-2">
              <span className="font-display text-5xl">{formatPrice(p.price)}</span>
              <span className="text-[14px] text-subtle">{p.cadence}</span>
            </p>
            <ul className="mt-6 flex-1 space-y-3">
              {p.features.map((f) => (
                <li key={f} className="flex gap-3 text-[14.5px]">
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
