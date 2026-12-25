import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { ownsInterview, requireIdentity } from "./authHelpers";

async function getOwnedInterview(ctx: MutationCtx, interviewId: Id<"interviews">) {
    const identity = await requireIdentity(ctx);
    const interview = await ctx.db.get(interviewId);
    if (!interview || !ownsInterview(interview, identity)) {
        throw new Error("Interview not found");
    }
    return interview;
}

export const createInterview = mutation({
    args: {
        jobTitle: v.optional(v.string()),
        jobDescription: v.optional(v.string()),
        questions: v.array(v.object({
            question: v.string(),
            type: v.string(),
            difficulty: v.string(),
        })),
    },
    handler: async (ctx, args) => {
        const identity = await requireIdentity(ctx);
        const interviewId = await ctx.db.insert("interviews", {
            userId: identity.subject,
            userEmail: identity.email,
            jobTitle: args.jobTitle,
            jobDescription: args.jobDescription,
            questions: args.questions,
            status: "pending",
            createdAt: Date.now(),
        });
        return interviewId;
    },
});

export const getUserInterviews = query({
    args: {},
    handler: async (ctx) => {
        const identity = await requireIdentity(ctx);
        const owned = await ctx.db
            .query("interviews")
            .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
            .collect();

        // Interviews created before userId existed, matched by email.
        const legacy = identity.email
            ? (await ctx.db
                .query("interviews")
                .withIndex("by_user", (q) => q.eq("userEmail", identity.email))
                .collect()
              ).filter((i) => !i.userId)
            : [];

        return [...owned, ...legacy].sort((a, b) => b.createdAt - a.createdAt);
    },
});

export const getInterview = query({
    args: { interviewId: v.id("interviews") },
    handler: async (ctx, args) => {
        const identity = await requireIdentity(ctx);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview || !ownsInterview(interview, identity)) return null;
        return interview;
    },
});

export const submitAnswers = mutation({
    args: {
        interviewId: v.id("interviews"),
        answers: v.array(v.object({
            questionIndex: v.number(),
            answer: v.string(),
        })),
    },
    handler: async (ctx, args) => {
        await getOwnedInterview(ctx, args.interviewId);
        await ctx.db.patch(args.interviewId, {
            answers: args.answers,
            mode: "text",
            status: "completed",
        });
    },
});

export const saveFeedback = mutation({
    args: {
        interviewId: v.id("interviews"),
        feedback: v.array(v.object({
            questionIndex: v.number(),
            rating: v.number(),
            feedback: v.string(),
        })),
    },
    handler: async (ctx, args) => {
        await getOwnedInterview(ctx, args.interviewId);
        await ctx.db.patch(args.interviewId, {
            feedback: args.feedback,
        });
    },
});
