import { ConvexError, v } from "convex/values";
import { mutation, type MutationCtx } from "./_generated/server";
import { requireIdentity } from "./authHelpers";
import { assertServer } from "./serverAuth";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Generous for real practice, low enough to stop someone running up AI and voice bills.
export const LIMITS = {
    questions: [{ windowMs: HOUR, max: 10 }, { windowMs: DAY, max: 30 }], // planning a new interview (Gemini + PDF)
    feedback: [{ windowMs: HOUR, max: 20 }], // scoring a finished interview (Gemini)
    voice: [{ windowMs: HOUR, max: 12 }], // starting or rejoining a voice session (LiveKit + speech)
} as const;

export type LimitKind = keyof typeof LIMITS;

const MESSAGES: Record<LimitKind, string> = {
    questions: "You’ve planned a lot of interviews recently. Please try again later, or use Practice again on an earlier interview.",
    feedback: "Too many scoring requests. Please wait a bit and try again.",
    voice: "Too many voice sessions started in the last hour. Please wait a bit and try again.",
};

/** Counts one use of `kind` for this user, or throws ConvexError RATE_LIMITED. Fixed windows. */
export async function consumeLimit(ctx: MutationCtx, userId: string, kind: LimitKind) {
    const now = Date.now();
    const rows = await Promise.all(
        LIMITS[kind].map(async (l) => {
            const key = `${userId}:${kind}:${l.windowMs}`;
            const windowStart = Math.floor(now / l.windowMs) * l.windowMs;
            const doc = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).first();
            const count = doc && doc.windowStart === windowStart ? doc.count : 0;
            return { l, key, windowStart, doc, count };
        })
    );

    const blocked = rows.find((r) => r.count >= r.l.max);
    if (blocked) {
        throw new ConvexError({
            code: "RATE_LIMITED",
            message: MESSAGES[kind],
            retryAfterMs: blocked.windowStart + blocked.l.windowMs - now,
        });
    }

    for (const r of rows) {
        if (r.doc) await ctx.db.patch(r.doc._id, { windowStart: r.windowStart, count: r.count + 1 });
        else await ctx.db.insert("rateLimits", { key: r.key, windowStart: r.windowStart, count: 1 });
    }
}

/** Called by our Next.js routes, as the signed-in user, before an expensive call. */
export const consume = mutation({
    args: { secret: v.string(), kind: v.union(v.literal("questions"), v.literal("feedback"), v.literal("voice")) },
    handler: async (ctx, args) => {
        assertServer(args.secret);
        const identity = await requireIdentity(ctx);
        await consumeLimit(ctx, identity.subject, args.kind);
    },
});
