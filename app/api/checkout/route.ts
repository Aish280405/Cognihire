import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { CountryCode } from "dodopayments/resources/misc";
import { PAID_PLAN_IDS, type PaidPlanId } from "@/lib/plans";
import { countryFromHeaders, dodo, productIdFor, regionFromHeaders } from "@/lib/billing-server";

// Creates a Dodo checkout session for a credit pack and returns its URL.
// The currency is decided here from the visitor's country, never from the browser.
export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Please sign in to buy credits." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const planId = body?.planId as PaidPlanId;
  if (!PAID_PLAN_IDS.includes(planId)) {
    return NextResponse.json({ error: "Unknown pack" }, { status: 400 });
  }

  const client = dodo();
  const region = regionFromHeaders(request.headers);
  const productId = productIdFor(planId, region);
  if (!client || !productId) {
    console.error("Dodo checkout is not configured", { hasKey: !!client, planId, region });
    return NextResponse.json({ error: "Checkout isn’t available yet. Please try again later." }, { status: 503 });
  }

  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  const country = (countryFromHeaders(request.headers) ?? (region === "IN" ? "IN" : "US")).toUpperCase();

  try {
    const session = await client.checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      ...(email ? { customer: { email, name: user?.fullName || undefined } } : {}),
      billing_address: { country: country as CountryCode },
      billing_currency: region === "IN" ? "INR" : "USD",
      // Read back by the webhook to credit the right account and pack.
      metadata: { userId, planId, region },
      return_url: `${request.nextUrl.origin}/billing?checkout=done`,
    });
    if (!session.checkout_url) throw new Error("No checkout URL returned");
    return NextResponse.json({ url: session.checkout_url });
  } catch (e) {
    console.error("Error creating Dodo checkout session:", e);
    return NextResponse.json({ error: "We couldn’t start checkout. Please try again." }, { status: 502 });
  }
}
