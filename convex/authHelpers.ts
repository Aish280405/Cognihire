import type { UserIdentity } from "convex/server";
import type { Doc } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

export async function requireIdentity(ctx: QueryCtx): Promise<UserIdentity> {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return identity;
}

// Interviews are owned by the Clerk user ID. Interviews created before userId
// existed fall back to matching the email claim, when the token includes one.
export function ownsInterview(interview: Doc<"interviews">, identity: UserIdentity): boolean {
    if (interview.userId) return interview.userId === identity.subject;
    return !!identity.email && interview.userEmail === identity.email;
}
