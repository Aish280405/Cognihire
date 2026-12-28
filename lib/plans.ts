// Pricing shown on /pricing. Credit packs replace monthly plans (decided 2026-12-26).
// Prices are placeholders: confirm before launch. Limits and credits are not enforced in the app yet.
import { minutesToCredits } from "@/lib/companies";

/**
 * Prices are set per region, not converted: India pays in rupees, everyone else in dollars.
 * The region comes from the visitor's country (see regionForCountry).
 */
export type Region = "IN" | "INTL";

export const CURRENCIES: Record<Region, { symbol: string; code: string; locale: string; label: string }> = {
  IN: { symbol: "₹", code: "INR", locale: "en-IN", label: "₹ INR" },
  INTL: { symbol: "$", code: "USD", locale: "en-US", label: "$ USD" },
};

// Used when the country is unknown (local development, or a host that doesn't send a country header).
export const DEFAULT_REGION: Region = "IN";

export function regionForCountry(country?: string | null): Region {
  if (!country) return DEFAULT_REGION;
  return country.toUpperCase() === "IN" ? "IN" : "INTL";
}

/** 1 credit = 15 minutes of voice interview. */
export const CREDIT_MINUTES = 15;

/** What common round lengths cost, for the "How credits work" section. */
export const CREDIT_EXAMPLES = [
  { minutes: 15, credits: minutesToCredits(15), label: "Quick round", example: "A TCS HR round, or a general warm-up" },
  { minutes: 30, credits: minutesToCredits(30), label: "Standard round", example: "An Amazon Leadership Principles round" },
  { minutes: 60, credits: minutesToCredits(60), label: "Full company round", example: "An Amazon bar raiser, start to finish" },
];

export type PlanId = "free" | "starter" | "prep" | "sprint";
export type PaidPlanId = Exclude<PlanId, "free">;
export const PAID_PLAN_IDS: PaidPlanId[] = ["starter", "prep", "sprint"];

// Free plan limits (enforced only when BILLING_ENFORCED=true on Convex).
// Keep in sync with FREE_* in convex/billing.ts.
export const FREE_VOICE_MINUTES = 5;
export const FREE_TEXT_PER_MONTH = 2;

/** What a pack adds to the buyer's wallet. Read on the server when a payment succeeds. */
export const PLAN_GRANTS: Record<PaidPlanId, { credits: number; textInterviews: number; textUnlimited: boolean }> = {
  starter: { credits: 4, textInterviews: 10, textUnlimited: false },
  prep: { credits: 10, textInterviews: 25, textUnlimited: false },
  sprint: { credits: 20, textInterviews: 0, textUnlimited: true },
};

export type Plan = {
  id: PlanId;
  name: string;
  price: number; // in the region's currency
  credits: number; // 0 for the free plan
  tagline: string;
  features: string[];
  cta: string;
  highlight?: boolean;
};

const PRICES: Record<PlanId, Record<Region, number>> = {
  free: { IN: 0, INTL: 0 },
  starter: { IN: 499, INTL: 9 },
  prep: { IN: 1099, INTL: 19 },
  sprint: { IN: 1999, INTL: 29 },
};

const PLAN_DEFS: Omit<Plan, "price">[] = [
  {
    id: "free",
    name: "Free",
    credits: 0,
    tagline: "Try it and see how it feels.",
    features: [
      "1 voice interview (up to 5 minutes)",
      "2 text interviews every month",
      "Full feedback report",
      "Questions built from your resume",
    ],
    cta: "Start free",
  },
  {
    id: "starter",
    name: "Starter",
    credits: 4,
    tagline: "One big interview coming up.",
    features: ["4 credits = 60 voice minutes", "10 text interviews", "All company-style rounds", "Credits never expire"],
    cta: "Buy 4 credits",
  },
  {
    id: "prep",
    name: "Prep pack",
    credits: 10,
    tagline: "For an active job hunt.",
    features: [
      "10 credits = 150 voice minutes",
      "25 text interviews",
      "All company-style rounds and rubrics",
      "Credits never expire",
    ],
    cta: "Buy 10 credits",
    highlight: true,
  },
  {
    id: "sprint",
    name: "Placement season",
    credits: 20,
    tagline: "Practice every round, weekly.",
    features: ["20 credits = 300 voice minutes", "Unlimited text interviews", "All company-style rounds and rubrics", "Credits never expire"],
    cta: "Buy 20 credits",
  },
];

export function getPlans(region: Region): Plan[] {
  return PLAN_DEFS.map((p) => ({ ...p, price: PRICES[p.id][region] }));
}

export function formatPrice(price: number, region: Region) {
  const c = CURRENCIES[region];
  const decimals = Number.isInteger(price) ? 0 : 2;
  return `${c.symbol}${price.toLocaleString(c.locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export function pricePerCredit(p: Plan, region: Region) {
  if (!p.credits) return 0;
  const per = p.price / p.credits;
  // Whole rupees, but cents for dollars ($19 / 10 = $1.90).
  return region === "IN" ? Math.round(per) : Math.round(per * 100) / 100;
}
