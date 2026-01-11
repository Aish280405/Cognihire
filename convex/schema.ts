import { defineTable, defineSchema } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
    UserTable:defineTable({
        name:v.string(),
        imageUrl:v.string(),
        email:v.string(),
    })
})