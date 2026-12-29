/**
 * Functions that only our Next.js server may call (webhooks, saving AI output) take a `secret`
 * argument that must equal the Convex env var SERVER_SECRET. The same value is in the Next.js
 * env, never in the browser, so a user calling these from devtools is rejected.
 */
export function assertServer(secret: string) {
    const expected = process.env.SERVER_SECRET;
    if (!expected || secret !== expected) throw new Error("Unauthorized");
}
