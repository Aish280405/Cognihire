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
    }).index("by_user", ["userEmail"]).index("by_userId", ["userId"]),
})
