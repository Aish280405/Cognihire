import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// These functions are called only by the LiveKit agent worker.
// They are guarded by a shared secret stored in the Convex env var AGENT_SECRET
// (set it with: npx convex env set AGENT_SECRET <value>).
function assertAgent(agentSecret: string) {
    const expected = process.env.AGENT_SECRET;
    if (!expected || agentSecret !== expected) {
        throw new Error("Unauthorized");
    }
}

const transcriptEntry = v.object({
    role: v.string(), // "interviewer" | "candidate"
    text: v.string(),
    ts: v.number(),
});

export const getInterviewForAgent = query({
    args: { interviewId: v.id("interviews"), agentSecret: v.string() },
    handler: async (ctx, args) => {
        assertAgent(args.agentSecret);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview) return null;
        return {
            jobTitle: interview.jobTitle,
            jobDescription: interview.jobDescription,
            questions: interview.questions,
            status: interview.status,
        };
    },
});

export const startVoiceSession = mutation({
    args: { interviewId: v.id("interviews"), agentSecret: v.string(), room: v.string() },
    handler: async (ctx, args) => {
        assertAgent(args.agentSecret);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview) throw new Error("Interview not found");
        if (interview.status === "completed") throw new Error("Interview already completed");
        await ctx.db.patch(args.interviewId, {
            mode: "voice",
            status: "in-progress",
            voiceStartedAt: Date.now(),
            voiceRoom: args.room,
            // A new session starts a fresh transcript.
            transcript: [],
        });
    },
});

export const appendTranscript = mutation({
    args: {
        interviewId: v.id("interviews"),
        agentSecret: v.string(),
        room: v.string(),
        entry: transcriptEntry,
    },
    handler: async (ctx, args) => {
        assertAgent(args.agentSecret);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview) throw new Error("Interview not found");
        // Ignore writes from an older session that is still shutting down.
        if (interview.voiceRoom !== args.room) return;
        await ctx.db.patch(args.interviewId, {
            transcript: [...(interview.transcript ?? []), args.entry],
        });
    },
});

export const finishVoiceSession = mutation({
    args: {
        interviewId: v.id("interviews"),
        agentSecret: v.string(),
        room: v.string(),
        durationSec: v.number(),
    },
    handler: async (ctx, args) => {
        assertAgent(args.agentSecret);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview) throw new Error("Interview not found");
        if (interview.voiceRoom !== args.room) return;
        const candidateSpoke = (interview.transcript ?? []).some(
            (t) => t.role === "candidate" && t.text.trim().length > 0
        );
        await ctx.db.patch(args.interviewId, {
            durationSec: Math.round(args.durationSec),
            // If the candidate never spoke (e.g. mic failed), let them retry.
            status: candidateSpoke ? "completed" : "pending",
        });
    },
});
