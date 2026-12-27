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
    // Company-round extras
    rubric: v.optional(v.array(v.object({
        id: v.string(),
        label: v.string(),
        score: v.number(),
        evidence: v.string(),
    }))),
    verdict: v.optional(v.string()), // "strong_hire" | "hire" | "lean_no" | "no_hire"
});

// The round plan, generated once at creation and read by text mode, the agent and feedback.
export const roundValidator = v.object({
    companyId: v.string(), // "general" for non-company rounds
    companyName: v.string(),
    roundTypeId: v.string(),
    roundName: v.string(),
    minutes: v.number(),
    credits: v.number(),
    style: v.string(),
    interviewerStyle: v.string(),
    phases: v.array(v.object({
        id: v.string(),
        kind: v.string(), // "intro" | "core" | "wrapup"
        title: v.string(),
        minutes: v.number(),
        focus: v.string(),
        rubricId: v.optional(v.string()),
        questionIndexes: v.array(v.number()),
    })),
    rubric: v.array(v.object({ id: v.string(), label: v.string(), description: v.string() })),
});

export const transcriptEntryValidator = v.object({
    role: v.string(), // "interviewer" | "candidate"
    text: v.string(),
    ts: v.number(),
    tag: v.optional(v.string()), // "question" | "followup" (interviewer lines only)
});
