import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { ownsInterview, requireIdentity } from "./authHelpers";

// Keep in sync with lib/plans.ts.
const FREE_VOICE_MINUTES = 5;
const FREE_TEXT_PER_MONTH = 2;
const CREDIT_MINUTES = 15;

/** Billing is only enforced when the Convex env var BILLING_ENFORCED is "true" (off during early access). */
function billingEnforced() {
    return process.env.BILLING_ENFORCED === "true";
}

/** Called by our Next.js webhook route. Guarded by the BILLING_SECRET env var (same value on both sides). */
function assertServer(secret: string) {
    const expected = process.env.BILLING_SECRET;
    if (!expected || secret !== expected) throw new Error("Unauthorized");
}

const monthKey = (ts = Date.now()) => new Date(ts).toISOString().slice(0, 7);
const creditsFor = (minutes: number) => Math.max(1, Math.round(minutes / CREDIT_MINUTES));

type Wallet = Doc<"wallets">;
const emptyWallet = (userId: string) => ({
    userId,
    credits: 0,
    textInterviews: 0,
    textUnlimited: false,
    freeVoiceUsed: false,
    freeTextMonth: monthKey(),
    freeTextUsed: 0,
    updatedAt: Date.now(),
});

async function findWallet(ctx: QueryCtx, userId: string) {
    return await ctx.db.query("wallets").withIndex("by_userId", (q) => q.eq("userId", userId)).first();
}

async function getOrCreateWallet(ctx: MutationCtx, userId: string): Promise<Wallet> {
    const existing = await findWallet(ctx, userId);
    if (existing) return existing;
    const id = await ctx.db.insert("wallets", emptyWallet(userId));
    return (await ctx.db.get(id))!;
}

function freeTextLeft(w: Pick<Wallet, "freeTextMonth" | "freeTextUsed">) {
    return w.freeTextMonth === monthKey() ? Math.max(0, FREE_TEXT_PER_MONTH - w.freeTextUsed) : FREE_TEXT_PER_MONTH;
}

// ---------- reads ----------

export const getMyWallet = query({
    args: {},
    handler: async (ctx) => {
        const identity = await requireIdentity(ctx);
        const w = (await findWallet(ctx, identity.subject)) ?? emptyWallet(identity.subject);
        const purchases = await ctx.db
            .query("purchases")
            .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
            .order("desc")
            .take(20);
        return {
            enforced: billingEnforced(),
            credits: w.credits,
            textInterviews: w.textInterviews,
            textUnlimited: w.textUnlimited,
            freeVoiceAvailable: !w.freeVoiceUsed,
            freeVoiceMinutes: FREE_VOICE_MINUTES,
            freeTextLeft: freeTextLeft(w),
            purchases: purchases.map((p) => ({
                paymentId: p.paymentId,
                planId: p.planId,
                credits: p.credits,
                amount: p.amount,
                currency: p.currency,
                status: p.status,
                createdAt: p.createdAt,
            })),
        };
    },
});

// ---------- purchases (webhook) ----------

export const recordPurchase = mutation({
    args: {
        secret: v.string(),
        paymentId: v.string(),
        userId: v.string(),
        planId: v.string(),
        credits: v.number(),
        textInterviews: v.number(),
        textUnlimited: v.boolean(),
        amount: v.number(),
        currency: v.string(),
    },
    handler: async (ctx, args) => {
        assertServer(args.secret);
        // Webhooks can be delivered more than once; each payment is credited once.
        const seen = await ctx.db.query("purchases").withIndex("by_paymentId", (q) => q.eq("paymentId", args.paymentId)).first();
        if (seen) return { duplicate: true };

        await ctx.db.insert("purchases", {
            paymentId: args.paymentId,
            userId: args.userId,
            planId: args.planId,
            credits: args.credits,
            textInterviews: args.textInterviews,
            textUnlimited: args.textUnlimited,
            amount: args.amount,
            currency: args.currency,
            status: "paid",
            createdAt: Date.now(),
        });
        const w = await getOrCreateWallet(ctx, args.userId);
        await ctx.db.patch(w._id, {
            credits: w.credits + args.credits,
            textInterviews: w.textInterviews + args.textInterviews,
            textUnlimited: w.textUnlimited || args.textUnlimited,
            updatedAt: Date.now(),
        });
        return { duplicate: false };
    },
});

export const recordRefund = mutation({
    args: { secret: v.string(), paymentId: v.string() },
    handler: async (ctx, args) => {
        assertServer(args.secret);
        const p = await ctx.db.query("purchases").withIndex("by_paymentId", (q) => q.eq("paymentId", args.paymentId)).first();
        if (!p || p.status === "refunded") return { found: !!p };

        await ctx.db.patch(p._id, { status: "refunded", refundedAt: Date.now() });
        const w = await getOrCreateWallet(ctx, p.userId);
        // Unlimited text stays only if another unrefunded purchase grants it.
        const others = await ctx.db.query("purchases").withIndex("by_userId", (q) => q.eq("userId", p.userId)).collect();
        const stillUnlimited = others.some((o) => o._id !== p._id && o.status === "paid" && o.textUnlimited);
        await ctx.db.patch(w._id, {
            credits: Math.max(0, w.credits - p.credits),
            textInterviews: Math.max(0, w.textInterviews - p.textInterviews),
            textUnlimited: stillUnlimited,
            updatedAt: Date.now(),
        });
        return { found: true };
    },
});

// ---------- charging ----------

/**
 * Reserves what a voice session costs, before the agent is dispatched.
 * Called by /api/livekit-token as the signed-in user. Charges once per interview:
 * rejoining or retrying the same interview doesn't charge again.
 */
export const reserveVoice = mutation({
    args: { interviewId: v.id("interviews") },
    handler: async (ctx, args) => {
        const identity = await requireIdentity(ctx);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview || !ownsInterview(interview, identity)) throw new ConvexError({ code: "NOT_FOUND", message: "Interview not found" });
        if (interview.status === "completed") throw new ConvexError({ code: "COMPLETED", message: "Interview already completed" });
        if (interview.voiceCharge) return interview.voiceCharge;

        const minutes = interview.round?.minutes ?? 20;
        const needed = creditsFor(minutes);

        if (!billingEnforced()) {
            const charge = { kind: "none", credits: 0 };
            await ctx.db.patch(args.interviewId, { voiceCharge: charge });
            return charge;
        }

        const w = await getOrCreateWallet(ctx, identity.subject);
        let charge: { kind: string; credits: number; maxMinutes?: number };
        if (w.credits >= needed) {
            await ctx.db.patch(w._id, { credits: w.credits - needed, updatedAt: Date.now() });
            charge = { kind: "credits", credits: needed };
        } else if (!w.freeVoiceUsed) {
            await ctx.db.patch(w._id, { freeVoiceUsed: true, updatedAt: Date.now() });
            charge = { kind: "free_trial", credits: 0, maxMinutes: FREE_VOICE_MINUTES };
        } else {
            throw new ConvexError({
                code: "NO_CREDITS",
                message: `This ${minutes}-minute round needs ${needed} ${needed === 1 ? "credit" : "credits"}. You have ${w.credits}.`,
            });
        }
        await ctx.db.patch(args.interviewId, { voiceCharge: charge });
        return charge;
    },
});

/** Gives back a voice charge when the candidate never spoke (mic failure, interviewer didn't join). */
export async function refundVoiceCharge(ctx: MutationCtx, interview: Doc<"interviews">) {
    const charge = interview.voiceCharge;
    if (!charge) return;
    if (interview.userId && charge.kind !== "none") {
        const w = await getOrCreateWallet(ctx, interview.userId);
        if (charge.kind === "credits") await ctx.db.patch(w._id, { credits: w.credits + charge.credits, updatedAt: Date.now() });
        if (charge.kind === "free_trial") await ctx.db.patch(w._id, { freeVoiceUsed: false, updatedAt: Date.now() });
    }
    await ctx.db.patch(interview._id, { voiceCharge: undefined });
}

/** Charges a text interview at submit time: free monthly allowance first, then pack. */
export async function chargeText(ctx: MutationCtx, interviewId: Id<"interviews">, userId: string) {
    if (!billingEnforced()) {
        await ctx.db.patch(interviewId, { textCharge: "none" });
        return;
    }
    const w = await getOrCreateWallet(ctx, userId);
    const month = monthKey();
    const used = w.freeTextMonth === month ? w.freeTextUsed : 0;
    let kind: string;
    if (used < FREE_TEXT_PER_MONTH) {
        await ctx.db.patch(w._id, { freeTextMonth: month, freeTextUsed: used + 1, updatedAt: Date.now() });
        kind = "free";
    } else if (w.textUnlimited) {
        kind = "unlimited";
    } else if (w.textInterviews > 0) {
        await ctx.db.patch(w._id, { textInterviews: w.textInterviews - 1, updatedAt: Date.now() });
        kind = "pack";
    } else {
        throw new ConvexError({
            code: "NO_TEXT",
            message: "You’ve used your free text interviews for this month. Get a credit pack to keep practicing.",
        });
    }
    await ctx.db.patch(interviewId, { textCharge: kind });
}
