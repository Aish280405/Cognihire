"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Orb } from "@/components/brand/Orb";
import ModeChooser from "./_components/ModeChooser";
import TextInterview from "./_components/TextInterview";
import VoiceInterview from "./_components/VoiceInterview";
import Report from "./_components/Report";

function InterviewView() {
  const params = useParams();
  const search = useSearchParams();
  const interviewId = params.interviewId as string;
  const { isAuthenticated } = useConvexAuth();
  const interview = useQuery(
    api.interviews.getInterview,
    isAuthenticated ? { interviewId: interviewId as Id<"interviews"> } : "skip"
  );

  const initial = search.get("mode");
  const [mode, setMode] = useState<"voice" | "text" | null>(initial === "voice" || initial === "text" ? initial : null);

  if (interview === undefined) {
    return (
      <div className="flex flex-col items-center py-24">
        <Orb size={60} state="thinking" />
        <p className="-mt-2 text-muted-foreground">Loading your interview…</p>
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="font-display text-3xl">Interview not found</h1>
        <p className="mt-3 text-muted-foreground">It may have been deleted, or it belongs to another account.</p>
        <Button asChild className="mt-6">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  if (interview.status === "completed") {
    return <Report interview={interview} />;
  }

  // A voice session that dropped mid-way goes straight back to voice.
  const effectiveMode = mode ?? (interview.status === "in-progress" && interview.mode === "voice" ? "voice" : null);

  if (effectiveMode === "voice") {
    return (
      <VoiceInterview
        interviewId={interviewId}
        jobTitle={interview.jobTitle}
        status={interview.status}
        questionCount={interview.questions.length}
        transcript={interview.transcript}
        onCancel={() => setMode(null)}
      />
    );
  }

  if (effectiveMode === "text") {
    return (
      <TextInterview
        interviewId={interviewId}
        jobTitle={interview.jobTitle}
        questions={interview.questions}
        onCancel={() => setMode(null)}
      />
    );
  }

  return <ModeChooser jobTitle={interview.jobTitle} questions={interview.questions} onPick={setMode} />;
}

export default function InterviewPage() {
  return (
    <Suspense>
      <InterviewView />
    </Suspense>
  );
}
