import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { AccessToken, RoomAgentDispatch, RoomConfiguration } from "livekit-server-sdk";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { getConvexForUser } from "@/lib/convexServer";

// Must match agentName in agent/src/main.ts
const AGENT_NAME = "cognihire-interviewer";

export async function POST(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET, NEXT_PUBLIC_CONVEX_URL } = process.env;
    if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET || !NEXT_PUBLIC_CONVEX_URL) {
        console.error("LiveKit or Convex environment variables are missing");
        return NextResponse.json({ error: "Voice interviews are not configured" }, { status: 500 });
    }

    const body = await request.json().catch(() => null);
    const interviewId = body?.interviewId;
    if (typeof interviewId !== "string" || !interviewId) {
        return NextResponse.json({ error: "Missing interviewId" }, { status: 400 });
    }

    const convex = await getConvexForUser();
    if (!convex) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // getInterview runs as this user and returns null unless they own the interview.
    let interview;
    try {
        interview = await convex.query(api.interviews.getInterview, {
            interviewId: interviewId as Id<"interviews">,
        });
    } catch {
        return NextResponse.json({ error: "Interview not found" }, { status: 404 });
    }
    if (!interview) {
        return NextResponse.json({ error: "Interview not found" }, { status: 404 });
    }

    if (interview.status === "completed") {
        return NextResponse.json({ error: "Interview already completed" }, { status: 409 });
    }

    // Charge credits (or the free trial) before dispatching the interviewer.
    // Charged once per interview, so rejoining a dropped round is free.
    try {
        await convex.mutation(api.billing.reserveVoice, { interviewId: interviewId as Id<"interviews"> });
    } catch (e) {
        if (e instanceof ConvexError && (e.data as any)?.code === "NO_CREDITS") {
            return NextResponse.json({ error: (e.data as any).message, code: "NO_CREDITS" }, { status: 402 });
        }
        if (e instanceof ConvexError && (e.data as any)?.code === "RATE_LIMITED") {
            return NextResponse.json({ error: (e.data as any).message, code: "RATE_LIMITED" }, { status: 429 });
        }
        console.error("Failed to reserve voice session:", e);
        return NextResponse.json({ error: "Could not start the voice interview." }, { status: 500 });
    }

    const user = await currentUser();

    // A fresh room per attempt so a stale room is never rejoined.
    const roomName = `interview_${interviewId}_${crypto.randomUUID().slice(0, 8)}`;

    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
        identity: userId,
        name: user?.firstName ?? undefined,
        ttl: "10m", // Time allowed to join; does not cut off a session already in progress.
    });
    token.addGrant({
        room: roomName,
        roomJoin: true,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
    });
    // Dispatch the interviewer agent into the room with the interview context.
    token.roomConfig = new RoomConfiguration({
        agents: [
            new RoomAgentDispatch({
                agentName: AGENT_NAME,
                metadata: JSON.stringify({
                    interviewId,
                    candidateName: user?.firstName ?? "",
                }),
            }),
        ],
    });

    return NextResponse.json({
        serverUrl: LIVEKIT_URL,
        participantToken: await token.toJwt(),
    });
}
