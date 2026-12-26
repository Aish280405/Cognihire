import { defineTable, defineSchema } from "convex/server"
import { v } from "convex/values"
import { feedbackItemValidator, questionValidator, reportValidator, transcriptEntryValidator } from "./validators"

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
        durationSec:v.optional(v.number()), // voice: session length; text: time from start to submit
    }).index("by_user", ["userEmail"]).index("by_userId", ["userId"]),
})
