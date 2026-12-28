// Server-only helpers for Dodo Payments. Never import this from client components.
import DodoPayments from "dodopayments";
import { PAID_PLAN_IDS, regionForCountry, type PaidPlanId, type Region } from "@/lib/plans";

/** Country of the visitor from the hosting platform's header (Vercel or Cloudflare). */
export function countryFromHeaders(h: Headers): string | null {
  return h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry");
}

export function regionFromHeaders(h: Headers): Region {
  return regionForCountry(countryFromHeaders(h));
}

// One Dodo product per pack per currency, created in the Dodo dashboard.
const PRODUCT_ENV: Record<PaidPlanId, Record<Region, string>> = {
  starter: { IN: "DODO_PRODUCT_STARTER_INR", INTL: "DODO_PRODUCT_STARTER_USD" },
  prep: { IN: "DODO_PRODUCT_PREP_INR", INTL: "DODO_PRODUCT_PREP_USD" },
  sprint: { IN: "DODO_PRODUCT_SPRINT_INR", INTL: "DODO_PRODUCT_SPRINT_USD" },
};

export function productIdFor(plan: PaidPlanId, region: Region): string | null {
  return process.env[PRODUCT_ENV[plan][region]] || null;
}

/** Checkout is on for a region once the API key and all its pack products are configured. */
export function checkoutEnabled(region: Region): boolean {
  return !!process.env.DODO_PAYMENTS_API_KEY && PAID_PLAN_IDS.every((p) => productIdFor(p, region));
}

export function dodo(): DodoPayments | null {
  const key = process.env.DODO_PAYMENTS_API_KEY;
  if (!key) return null;
  return new DodoPayments({
    bearerToken: key,
    environment: process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode" ? "live_mode" : "test_mode",
    webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY ?? null,
  });
}
