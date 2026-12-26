import { v } from "convex/values";

export const questionValidator = v.object({
    question: v.string(),
    type: v.string(),
    difficulty: v.string(),
});

export const feedbackItemValidator = v.object({
    questionIndex: v.number(),
    rating: v.number(),
    feedback: v.string(),
    // Short summary of what the candidate said (voice interviews have no per-question answers).
    answerSummary: v.optional(v.string()),
});

export const reportValidator = v.object({
    overall: v.number(),
    skills: v.object({
        clarity: v.number(),
        depth: v.number(),
        structure: v.number(),
        communication: v.number(),
    }),
    strengths: v.array(v.string()),
    improvements: v.array(v.string()),
});

export const transcriptEntryValidator = v.object({
    role: v.string(), // "interviewer" | "candidate"
    text: v.string(),
    ts: v.number(),
    tag: v.optional(v.string()), // "question" | "followup" (interviewer lines only)
});
