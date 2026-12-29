import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { ownsInterview, requireIdentity } from "./authHelpers";
import { feedbackItemValidator, questionValidator, reportValidator, roundValidator } from "./validators";
import { chargeText } from "./billing";
import { assertServer } from "./serverAuth";

async function getOwnedInterview(ctx: MutationCtx, interviewId: Id<"interviews">) {
    const identity = await requireIdentity(ctx);
    const interview = await ctx.db.get(interviewId);
    if (!interview || !ownsInterview(interview, identity)) {
        throw new Error("Interview not found");
    }
    return { interview, identity };
}

// Limits on what a candidate can store. They keep AI prompts and documents a sane size.
const MAX_ANSWER_CHARS = 6_000;
const MAX_QUESTIONS = 30;

/**
 * Creates an interview from the plan /api/generate_interview_ques just generated.
 * Server-only (SERVER_SECRET), so the questions and round instructions the voice agent
 * reads always come from our server, never from the browser.
 */
export const createFromServer = mutation({
    args: {
        secret: v.string(),
        jobTitle: v.optional(v.string()),
        jobDescription: v.optional(v.string()),
        questions: v.array(questionValidator),
        round: v.optional(roundValidator),
    },
    handler: async (ctx, args) => {
        assertServer(args.secret);
        const identity = await requireIdentity(ctx);
        if (args.questions.length === 0 || args.questions.length > MAX_QUESTIONS) {
            throw new Error("Invalid question plan");
        }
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
        const seen = new Set<number>();
        for (const a of args.answers) {
            const valid = Number.isInteger(a.questionIndex) && a.questionIndex >= 0 && a.questionIndex < interview.questions.length;
            if (!valid || seen.has(a.questionIndex)) throw new Error("Invalid answers");
            if (a.answer.length > MAX_ANSWER_CHARS) {
                throw new ConvexError({ code: "TOO_LONG", message: `Each answer can be up to ${MAX_ANSWER_CHARS.toLocaleString("en-US")} characters.` });
            }
            seen.add(a.questionIndex);
        }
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

/**
 * Saves the AI report. Server-only (SERVER_SECRET): /api/generate_feedback builds the report
 * from the answers and transcript stored here, so a candidate can't write their own score.
 * A report is written once; it can't be replaced afterwards.
 */
export const saveFeedbackFromServer = mutation({
    args: {
        secret: v.string(),
        interviewId: v.id("interviews"),
        feedback: v.array(feedbackItemValidator),
        report: reportValidator,
    },
    handler: async (ctx, args) => {
        assertServer(args.secret);
        const { interview } = await getOwnedInterview(ctx, args.interviewId);
        if (interview.status !== "completed") throw new Error("Interview isn't finished");
        if (interview.feedback?.length) return { saved: false };
        await ctx.db.patch(args.interviewId, { feedback: args.feedback, report: args.report });
        return { saved: true };
    },
});
