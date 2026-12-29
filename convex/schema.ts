import { defineTable, defineSchema } from "convex/server"
import { v } from "convex/values"
import { feedbackItemValidator, questionValidator, reportValidator, roundValidator, transcriptEntryValidator } from "./validators"

export default defineSchema({
    UserTable:defineTable({
        userId:v.optional(v.string()), // Clerk user ID (identity.subject)
        name:v.string(),
        imageUrl:v.string(),
        email:v.string(),
    }).index("by_userId", ["userId"]),
    interviews:defineTable({
        userId:v.optional(v.string()), // Clerk user ID; missing on interviews created before auth
        userEmail:v.optional(v.string()),
        jobTitle:v.optional(v.string()),
        jobDescription:v.optional(v.string()),
        questions:v.array(questionValidator),
        round:v.optional(roundValidator), // company/round plan; missing on interviews created before company rounds
        answers:v.optional(v.array(v.object({
            questionIndex:v.number(),
            answer:v.string(),
        }))),
        feedback:v.optional(v.array(feedbackItemValidator)),
        report:v.optional(reportValidator), // overall score, skills, strengths, improvements
        status:v.string(), // "pending" | "in-progress" | "completed"
        createdAt:v.number(),
        completedAt:v.optional(v.number()),
        // Voice interviews
        mode:v.optional(v.string()), // "text" | "voice"
        transcript:v.optional(v.array(transcriptEntryValidator)),
        voiceStartedAt:v.optional(v.number()),
        voiceRoom:v.optional(v.string()), // LiveKit room of the current voice session
        durationSec:v.optional(v.number()), // voice: total talk time; text: time from start to submit
        voiceUsedSec:v.optional(v.number()), // voice time used by earlier sessions of a resumable round
        voiceDisconnectedAt:v.optional(v.number()), // set when a company round dropped and can be rejoined
        endedEarly:v.optional(v.boolean()), // a dropped round that wasn't rejoined in time
        // Billing: what this interview was charged (set once; rejoining doesn't charge again)
        voiceCharge:v.optional(v.object({
            kind:v.string(), // "credits" | "free_trial" | "none" (billing not enforced)
            credits:v.number(),
            maxMinutes:v.optional(v.number()), // cap for the free trial
        })),
        textCharge:v.optional(v.string()), // "free" | "pack" | "unlimited" | "none"
    }).index("by_user", ["userEmail"]).index("by_userId", ["userId"]),

    // One per user. Created on first purchase or charge.
    wallets:defineTable({
        userId:v.string(), // Clerk user ID
        credits:v.number(), // 1 credit = 15 voice minutes
        textInterviews:v.number(), // from packs; never expire
        textUnlimited:v.boolean(),
        freeVoiceUsed:v.boolean(), // the one free 5-minute voice interview
        freeTextMonth:v.string(), // "YYYY-MM" the counter below belongs to
        freeTextUsed:v.number(),
        updatedAt:v.number(),
    }).index("by_userId", ["userId"]),

    // One per Dodo payment. paymentId makes webhook handling idempotent.
    purchases:defineTable({
        paymentId:v.string(),
        userId:v.string(),
        planId:v.string(),
        credits:v.number(),
        textInterviews:v.number(),
        textUnlimited:v.boolean(),
        amount:v.number(), // smallest currency unit, as reported by Dodo
        currency:v.string(),
        status:v.string(), // "paid" | "refunded"
        createdAt:v.number(),
        refundedAt:v.optional(v.number()),
    }).index("by_paymentId", ["paymentId"]).index("by_userId", ["userId"]),

    // Per-user usage counters for expensive actions (AI calls, voice sessions). See convex/rateLimits.ts.
    rateLimits:defineTable({
        key:v.string(), // "<userId>:<kind>:<windowMs>"
        windowStart:v.number(),
        count:v.number(),
    }).index("by_key", ["key"]),
})
