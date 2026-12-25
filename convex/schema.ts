import { defineTable, defineSchema } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
    UserTable:defineTable({
        name:v.string(),
        imageUrl:v.string(),
        email:v.string(),
    }),
    interviews:defineTable({
        userEmail:v.string(),
        jobTitle:v.optional(v.string()),
        jobDescription:v.optional(v.string()),
        questions:v.array(v.object({
            question:v.string(),
            type:v.string(),
            difficulty:v.string(),
        })),
        answers:v.optional(v.array(v.object({
            questionIndex:v.number(),
            answer:v.string(),
        }))),
        feedback:v.optional(v.array(v.object({
            questionIndex:v.number(),
            rating:v.number(),
            feedback:v.string(),
        }))),
        status:v.string(), // "pending" | "in-progress" | "completed"
        createdAt:v.number(),
        // Voice interviews
        mode:v.optional(v.string()), // "text" | "voice"
        transcript:v.optional(v.array(v.object({
            role:v.string(), // "interviewer" | "candidate"
            text:v.string(),
            ts:v.number(),
        }))),
        voiceStartedAt:v.optional(v.number()),
        voiceRoom:v.optional(v.string()), // LiveKit room of the current voice session
        durationSec:v.optional(v.number()),
    }).index("by_user", ["userEmail"]),
})