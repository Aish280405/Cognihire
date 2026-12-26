// Pricing shown on /pricing. These are proposed placeholders: confirm prices,
// currency and limits before launch. Limits are not enforced in the app yet.
export const CURRENCY = { symbol: "₹", code: "INR" } as const;

// Flip to true once checkout is wired up.
export const CHECKOUT_READY = false;

export type Plan = {
  id: "free" | "pro" | "pack";
  name: string;
  price: number;
  cadence: string;
  tagline: string;
  features: string[];
  cta: string;
  highlight?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    cadence: "forever",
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
    id: "pro",
    name: "Pro",
    price: 999,
    cadence: "per month",
    tagline: "For an active job hunt.",
    features: [
      "6 voice interviews a month (20 minutes each)",
      "Unlimited text interviews",
      "Skill breakdown and progress tracking",
      "Download reports as PDF",
      "Cancel anytime",
    ],
    cta: "Get Pro",
    highlight: true,
  },
  {
    id: "pack",
    name: "Interview pack",
    price: 499,
    cadence: "one-time",
    tagline: "Got one big interview coming up?",
    features: [
      "3 voice interviews (20 minutes each)",
      "Never expire",
      "Full feedback report for each",
      "No subscription",
    ],
    cta: "Buy pack",
  },
];

export function formatPrice(price: number) {
  return price === 0 ? `${CURRENCY.symbol}0` : `${CURRENCY.symbol}${price.toLocaleString("en-IN")}`;
}
