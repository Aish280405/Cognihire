import { auth } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";

// Returns a Convex client that acts as the signed-in Clerk user, or null if
// the request isn't signed in or the Clerk token for Convex can't be issued.
export async function getConvexForUser(): Promise<ConvexHttpClient | null> {
    const { userId, sessionClaims, getToken } = await auth();
    if (!userId) return null;

    // Clerk's Convex integration puts aud=convex on the session token itself;
    // older setups use a JWT template named "convex". Mirrors ConvexProviderWithClerk.
    const token = sessionClaims?.aud === "convex"
        ? await getToken()
        : await getToken({ template: "convex" }).catch(() => null);
    if (!token) return null;

    const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
    client.setAuth(token);
    return client;
}

/**
 * Shared secret for Convex functions only this server may call (see convex/serverAuth.ts).
 * Must equal the SERVER_SECRET env var on the Convex deployment. Never send it to the browser.
 */
export function serverSecret(): string | null {
    return process.env.SERVER_SECRET || null;
}

/** The { code, message } a Convex function threw with ConvexError, if any. */
export function convexErrorData(e: unknown): { code?: string; message?: string } | null {
    return e instanceof ConvexError && e.data && typeof e.data === "object" ? (e.data as any) : null;
}
