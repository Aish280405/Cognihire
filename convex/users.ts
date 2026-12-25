import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireIdentity } from "./authHelpers";

// Creates the signed-in user's profile row if it doesn't exist yet.
// The row is keyed by the Clerk user ID from the verified token; name, image
// and email are profile data supplied by the client.
export const CreateNewUser = mutation({
    args: {
        name: v.string(),
        imageUrl: v.string(),
        email: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await requireIdentity(ctx);

        const existing = await ctx.db
            .query("UserTable")
            .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
            .first();
        if (existing) return existing;

        // Claim a row created before userId existed, only if the verified email matches.
        if (identity.email) {
            const legacy = await ctx.db
                .query("UserTable")
                .filter((q) => q.eq(q.field("email"), identity.email))
                .first();
            if (legacy && !legacy.userId) {
                await ctx.db.patch(legacy._id, { userId: identity.subject });
                return { ...legacy, userId: identity.subject };
            }
        }

        const data = {
            userId: identity.subject,
            email: identity.email ?? args.email,
            imageUrl: args.imageUrl,
            name: args.name,
        };
        const _id = await ctx.db.insert("UserTable", data);
        return { ...data, _id };
    },
});
