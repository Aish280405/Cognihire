import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { ownsInterview, requireIdentity } from "./authHelpers";
import { feedbackItemValidator, questionValidator, reportValidator, roundValidator } from "./validators";
import { chargeText } from "./billing";

async function getOwnedInterview(ctx: MutationCtx, interviewId: Id<"interviews">) {
    const identity = await requireIdentity(ctx);
    const interview = await ctx.db.get(interviewId);
    if (!interview || !ownsInterview(interview, identity)) {
        throw new Error("Interview not found");
    }
    return { interview, identity };
}

export const createInterview = mutation({
    args: {
        jobTitle: v.optional(v.string()),
        jobDescription: v.optional(v.string()),
        questions: v.array(questionValidator),
        round: v.optional(roundValidator),
    },
    handler: async (ctx, args) => {
        const identity = await requireIdentity(ctx);
        if (args.round) {
            const total = args.round.phases.reduce((s, p) => s + p.minutes, 0);
            const indexes = args.round.phases.flatMap((p) => p.questionIndexes);
            if (total !== args.round.minutes || indexes.some((i) => i < 0 || i >= args.questions.length)) {
                throw new Error("Invalid round plan");
            }
        }
        const interviewId = await ctx.db.insert("interviews", {
            userId: identity.subject,
            userEmail: identity.email,
            jobTitle: args.jobTitle,
            jobDescription: args.jobDescription,
            questions: args.questions,
            round: args.round,
            status: "pending",
            createdAt: Date.now(),
        });
        return interviewId;
    },
});

// Starts a fresh attempt with the same questions. No new AI call needed.
export const practiceAgain = mutation({
    args: { interviewId: v.id("interviews") },
    handler: async (ctx, args) => {
        const { interview, identity } = await getOwnedInterview(ctx, args.interviewId);
        return await ctx.db.insert("interviews", {
            userId: identity.subject,
            userEmail: identity.email,
            jobTitle: interview.jobTitle,
            jobDescription: interview.jobDescription,
            questions: interview.questions,
            round: interview.round,
            status: "pending",
            createdAt: Date.now(),
        });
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
        durationSec: v.optional(v.number()),
    },
    handler: async (ctx, args) => {
        const { interview, identity } = await getOwnedInterview(ctx, args.interviewId);
        if (interview.status === "completed") throw new Error("Interview already completed");
        if (!interview.textCharge) await chargeText(ctx, args.interviewId, identity.subject);
        await ctx.db.patch(args.interviewId, {
            answers: args.answers,
            mode: "text",
            status: "completed",
            completedAt: Date.now(),
            ...(args.durationSec !== undefined
                ? { durationSec: Math.max(0, Math.round(args.durationSec)) }
                : {}),
        });
    },
});

// Lets the candidate stop waiting to rejoin a dropped round and get feedback now.
export const finishDroppedRound = mutation({
    args: { interviewId: v.id("interviews") },
    handler: async (ctx, args) => {
        const { interview } = await getOwnedInterview(ctx, args.interviewId);
        if (interview.status !== "in-progress" || !interview.voiceDisconnectedAt) return;
        await ctx.db.patch(args.interviewId, {
            status: "completed",
            completedAt: Date.now(),
            endedEarly: true,
            voiceDisconnectedAt: undefined,
        });
    },
});

export const saveFeedback = mutation({
    args: {
        interviewId: v.id("interviews"),
        feedback: v.array(feedbackItemValidator),
        report: v.optional(reportValidator),
    },
    handler: async (ctx, args) => {
        await getOwnedInterview(ctx, args.interviewId);
        await ctx.db.patch(args.interviewId, {
            feedback: args.feedback,
            ...(args.report ? { report: args.report } : {}),
        });
    },
});
