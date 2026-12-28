import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { PAID_PLAN_IDS, PLAN_GRANTS, type PaidPlanId } from "@/lib/plans";
import { dodo } from "@/lib/billing-server";

// Dodo Payments webhook. Public route: authenticity comes from the signature check.
// Returning a non-2xx makes Dodo retry, so errors that a retry could fix return 500.
export async function POST(request: NextRequest) {
  const client = dodo();
  const secret = process.env.BILLING_SECRET;
  if (!client || !process.env.DODO_PAYMENTS_WEBHOOK_KEY || !secret) {
    console.error("Dodo webhook is not configured");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const body = await request.text();
  let event: any;
  try {
    event = client.webhooks.unwrap(body, {
      headers: {
        "webhook-id": request.headers.get("webhook-id") ?? "",
        "webhook-signature": request.headers.get("webhook-signature") ?? "",
        "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
      },
    });
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

  try {
    if (event.type === "payment.succeeded") {
      const p = event.data;
      const userId = p?.metadata?.userId;
      const planId = p?.metadata?.planId as PaidPlanId;
      if (typeof userId !== "string" || !PAID_PLAN_IDS.includes(planId)) {
        // Not one of our credit-pack checkouts; nothing to do, and retrying won't help.
        console.warn("Dodo payment without Cognihire metadata", { paymentId: p?.payment_id });
        return NextResponse.json({ ok: true });
      }
      // Grants come from our own plan table, never from the payload.
      const grant = PLAN_GRANTS[planId];
      await convex.mutation(api.billing.recordPurchase, {
        secret,
        paymentId: String(p.payment_id),
        userId,
        planId,
        credits: grant.credits,
        textInterviews: grant.textInterviews,
        textUnlimited: grant.textUnlimited,
        amount: Number(p.total_amount ?? 0),
        currency: String(p.currency ?? ""),
      });
    } else if (event.type === "refund.succeeded") {
      const r = event.data;
      if (r?.is_partial) {
        console.warn("Partial refund: credits left unchanged", { paymentId: r.payment_id, refundId: r.refund_id });
      } else if (r?.payment_id) {
        await convex.mutation(api.billing.recordRefund, { secret, paymentId: String(r.payment_id) });
      }
    }
  } catch (e) {
    console.error("Error handling Dodo webhook:", e);
    return NextResponse.json({ error: "Failed to process" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
