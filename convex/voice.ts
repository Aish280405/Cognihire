import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { transcriptEntryValidator } from "./validators";
import { refundVoiceCharge } from "./billing";

// How long a dropped company round can be rejoined before it's scored as-is.
// Keep in sync with RESUME_WINDOW_MS in lib/round.ts (shown in the UI).
const RESUME_WINDOW_MS = 10 * 60 * 1000;

// These functions are called only by the LiveKit agent worker.
// They are guarded by a shared secret stored in the Convex env var AGENT_SECRET
// (set it with: npx convex env set AGENT_SECRET <value>).
function assertAgent(agentSecret: string) {
    const expected = process.env.AGENT_SECRET;
    if (!expected || agentSecret !== expected) {
        throw new Error("Unauthorized");
    }
}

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
            round: interview.round ?? null,
            // Free trial sessions are capped (e.g. 5 minutes).
            maxMinutes: interview.voiceCharge?.maxMinutes ?? null,
        };
    },
});

/**
 * Starts (or resumes) a voice session. A company round that dropped within the
 * resume window continues with its transcript and used time; anything else starts fresh.
 */
export const startVoiceSession = mutation({
    args: { interviewId: v.id("interviews"), agentSecret: v.string(), room: v.string() },
    handler: async (ctx, args) => {
        assertAgent(args.agentSecret);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview) throw new Error("Interview not found");
        if (interview.status === "completed") throw new Error("Interview already completed");

        const now = Date.now();
        const transcript = interview.transcript ?? [];
        const lastActivity = transcript.length ? transcript[transcript.length - 1].ts : 0;
        const canResume = !!interview.round && interview.status === "in-progress" && transcript.length > 0;
        // Two ways a round gets interrupted:
        // 1. The candidate left (tab closed, refresh): the agent finished and set voiceDisconnectedAt.
        // 2. The network dropped: the old agent never finished, so judge by the last transcript line.
        const leftRecently = !!interview.voiceDisconnectedAt && now - interview.voiceDisconnectedAt <= RESUME_WINDOW_MS;
        const droppedRecently = !interview.voiceDisconnectedAt && now - lastActivity <= RESUME_WINDOW_MS;

        if (canResume && (leftRecently || droppedRecently)) {
            const usedSec = leftRecently
                ? interview.voiceUsedSec ?? 0
                : (interview.voiceUsedSec ?? 0) + Math.max(0, (lastActivity - (interview.voiceStartedAt ?? lastActivity)) / 1000);
            await ctx.db.patch(args.interviewId, {
                voiceStartedAt: now,
                voiceRoom: args.room,
                voiceUsedSec: Math.round(usedSec),
                voiceDisconnectedAt: undefined,
            });
            return { resumed: true, usedSec: Math.round(usedSec), transcript };
        }

        await ctx.db.patch(args.interviewId, {
            mode: "voice",
            status: "in-progress",
            voiceStartedAt: now,
            voiceRoom: args.room,
            // A new session starts a fresh transcript.
            transcript: [],
            voiceUsedSec: 0,
            voiceDisconnectedAt: undefined,
            endedEarly: undefined,
        });
        return { resumed: false, usedSec: 0, transcript: [] };
    },
});

export const appendTranscript = mutation({
    args: {
        interviewId: v.id("interviews"),
        agentSecret: v.string(),
        room: v.string(),
        entry: transcriptEntryValidator,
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
        durationSec: v.number(), // this session only
        reason: v.optional(v.string()), // why the session closed
    },
    handler: async (ctx, args) => {
        assertAgent(args.agentSecret);
        const interview = await ctx.db.get(args.interviewId);
        if (!interview) throw new Error("Interview not found");
        if (interview.voiceRoom !== args.room) return;

        const now = Date.now();
        const usedSec = Math.round((interview.voiceUsedSec ?? 0) + args.durationSec);
        const candidateSpoke = (interview.transcript ?? []).some(
            (t) => t.role === "candidate" && t.text.trim().length > 0
        );

        if (!candidateSpoke) {
            // Mic failed or the candidate never answered: let them retry from scratch,
            // and give back what the session cost.
            await refundVoiceCharge(ctx, interview);
            await ctx.db.patch(args.interviewId, { durationSec: usedSec, status: "pending" });
            return;
        }

        // A company round that dropped with time left can be rejoined for a while.
        const timeLeft = interview.round ? interview.round.minutes * 60 - usedSec : 0;
        if (interview.round && args.reason === "participant_disconnected" && timeLeft > 60) {
            await ctx.db.patch(args.interviewId, {
                status: "in-progress",
                durationSec: usedSec,
                voiceUsedSec: usedSec,
                voiceDisconnectedAt: now,
            });
            await ctx.scheduler.runAfter(RESUME_WINDOW_MS, internal.voice.expireResume, {
                interviewId: args.interviewId,
                disconnectedAt: now,
            });
            return;
        }

        await ctx.db.patch(args.interviewId, {
            durationSec: usedSec,
            voiceUsedSec: usedSec,
            status: "completed",
            completedAt: now,
        });
    },
});

/** Completes a dropped round that wasn't rejoined within the window. */
export const expireResume = internalMutation({
    args: { interviewId: v.id("interviews"), disconnectedAt: v.number() },
    handler: async (ctx, args) => {
        const interview = await ctx.db.get(args.interviewId);
        if (!interview || interview.status !== "in-progress") return;
        if (interview.voiceDisconnectedAt !== args.disconnectedAt) return; // rejoined since
        await ctx.db.patch(args.interviewId, {
            status: "completed",
            completedAt: Date.now(),
            endedEarly: true,
            voiceDisconnectedAt: undefined,
        });
    },
});
