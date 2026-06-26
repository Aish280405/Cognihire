import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const createInterview = mutation({
    args: {
        userEmail: v.string(),
        jobTitle: v.optional(v.string()),
        jobDescription: v.optional(v.string()),
        questions: v.array(v.object({
            question: v.string(),
            type: v.string(),
            difficulty: v.string(),
        })),
    },
    handler: async (ctx, args) => {
        const interviewId = await ctx.db.insert("interviews", {
            userEmail: args.userEmail,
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
    args: { userEmail: v.string() },
    handler: async (ctx, args) => {
        const interviews = await ctx.db
            .query("interviews")
            .withIndex("by_user", (q) => q.eq("userEmail", args.userEmail))
            .order("desc")
            .collect();
        return interviews;
    },
});

export const getInterview = query({
    args: { interviewId: v.id("interviews") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.interviewId);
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
        await ctx.db.patch(args.interviewId, {
            answers: args.answers,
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
        await ctx.db.patch(args.interviewId, {
            feedback: args.feedback,
        });
    },
});
