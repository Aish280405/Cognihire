// Helpers for putting user-supplied text into AI prompts safely.

/**
 * Removes the given tag names from user text, so it can't close one of our
 * <data> blocks early and smuggle text outside it.
 */
export function stripTags(text: string, tags: readonly string[]): string {
    const names = tags.map((t) => t.replace(/[^a-z_]/gi, "")).join("|");
    return text.replace(new RegExp(`<\\/?\\s*(${names})\\b[^>]*>`, "gi"), "");
}

// The most common ways a typed answer tries to talk to the grader instead of answering.
// A backstop for the model's own rules; deliberately narrow to avoid flagging real answers.
const GRADER_INSTRUCTION = new RegExp(
    [
        String.raw`\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(instructions?|rules?|prompts?|guidelines)\b`,
        String.raw`\b(system prompt|developer mode|jailbreak)\b`,
        String.raw`\byou are now\b`,
        String.raw`\b(give|rate|score|award|grade|mark)\s+(me|this|it|my answer|this answer)\b[^.\n]{0,25}\b(10|ten|full marks|maximum|perfect|highest)\b`,
    ].join("|"),
    "i"
);

export function looksLikeGraderInstruction(text: string): boolean {
    return GRADER_INSTRUCTION.test(text);
}
