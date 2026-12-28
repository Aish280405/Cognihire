"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import { CheckCircle2, Coins, Keyboard, Mic, XCircle } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Glow } from "@/components/brand/Glow";
import { CREDIT_MINUTES } from "@/lib/plans";

const PLAN_NAMES: Record<string, string> = { starter: "Starter", prep: "Prep pack", sprint: "Placement season" };

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency }).format(amount / 100);
  } catch {
    return `${amount / 100} ${currency}`;
  }
}

function BillingView() {
  const params = useSearchParams();
  const { isAuthenticated } = useConvexAuth();
  const wallet = useQuery(api.billing.getMyWallet, isAuthenticated ? {} : "skip");
  const returned = params.get("checkout") === "done";
  const status = params.get("status");

  return (
    <div className="relative">
      <Glow color="sky" className="-top-20 right-10 size-80" />
      <Glow color="butter" className="-top-10 right-72 size-56" />

      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-subtle">BILLING</p>
          <h1 className="font-display mt-2 text-[40px] leading-tight">Credits</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">1 credit = {CREDIT_MINUTES} minutes of voice interview. Credits never expire.</p>
        </div>
        <Button asChild variant="coral">
          <Link href="/pricing">Get more credits →</Link>
        </Button>
      </div>

      {returned && (
        <div
          className={
            status === "failed" || status === "cancelled"
              ? "relative mt-6 flex items-start gap-3 rounded-3xl bg-coral-soft p-5 text-coral-ink"
              : "relative mt-6 flex items-start gap-3 rounded-3xl bg-sage-soft p-5 text-sage-ink"
          }
        >
          {status === "failed" || status === "cancelled" ? <XCircle className="mt-0.5 size-5 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-5 shrink-0" />}
          <p className="text-[14.5px]">
            {status === "failed" || status === "cancelled"
              ? "The payment didn’t go through, and you weren’t charged. You can try again from the pricing page."
              : "Thanks for your purchase! Your credits appear here within a few seconds of the payment confirming."}
          </p>
        </div>
      )}

      {wallet && !wallet.enforced && (
        <p className="relative mt-6 inline-flex rounded-full bg-sky-soft px-4 py-2 text-[13.5px] font-medium text-sky-ink">
          Early access: interviews don’t use credits yet.
        </p>
      )}

      <div className="relative mt-8 grid gap-5 md:grid-cols-3">
        <div className="rounded-[28px] bg-gradient-to-br from-coral to-[#FF946F] p-7 text-white shadow-soft">
          <Coins className="size-6" />
          <p className="mt-4 text-[14px] text-white/85">Voice credits</p>
          <p className="font-display text-[54px] leading-none">{wallet?.credits ?? "–"}</p>
          <p className="mt-2 text-[13.5px] text-white/85">
            {wallet ? `${wallet.credits * CREDIT_MINUTES} voice minutes` : "Loading…"}
          </p>
        </div>
        <div className="rounded-[28px] border border-sky bg-sky-soft p-7 dark:border-line">
          <Keyboard className="size-6 text-sky-ink" />
          <p className="mt-4 text-[14px] text-sky-ink/80">Text interviews from packs</p>
          <p className="font-display text-[54px] leading-none">{wallet ? (wallet.textUnlimited ? "∞" : wallet.textInterviews) : "–"}</p>
          <p className="mt-2 text-[13.5px] text-sky-ink/80">{wallet?.textUnlimited ? "Unlimited with Placement season" : "Never expire"}</p>
        </div>
        <div className="rounded-[28px] border border-line bg-card p-7 shadow-lift">
          <Mic className="size-6 text-coral" />
          <p className="mt-4 text-[14px] text-muted-foreground">Free plan</p>
          <ul className="mt-3 space-y-2 text-[14.5px]">
            <li>
              Free {wallet?.freeVoiceMinutes ?? 5}-minute voice interview:{" "}
              <b>{wallet ? (wallet.freeVoiceAvailable ? "available" : "used") : "–"}</b>
            </li>
            <li>
              Free text interviews left this month: <b>{wallet?.freeTextLeft ?? "–"}</b>
            </li>
          </ul>
        </div>
      </div>

      <h2 className="font-display relative mt-12 text-[26px]">Purchases</h2>
      <div className="relative mt-5 overflow-hidden rounded-[24px] border border-line bg-card shadow-lift">
        {!wallet ? (
          <p className="p-6 text-muted-foreground">Loading…</p>
        ) : wallet.purchases.length === 0 ? (
          <p className="p-6 text-muted-foreground">No purchases yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {wallet.purchases.map((p) => (
              <li key={p.paymentId} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div>
                  <p className="font-semibold">{PLAN_NAMES[p.planId] ?? p.planId}</p>
                  <p className="text-[12.5px] text-subtle">
                    {new Date(p.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} · {p.credits} credits
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{money(p.amount, p.currency)}</span>
                  {p.status === "refunded" && (
                    <span className="rounded-full bg-butter px-2.5 py-0.5 text-[12px] font-semibold text-[#8A6D1F]">Refunded</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense>
      <BillingView />
    </Suspense>
  );
}
