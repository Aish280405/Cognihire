"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  useLocalParticipant,
  useRoomContext,
  useTrackVolume,
  useVoiceAssistant,
} from "@livekit/components-react";
import { ArrowLeft, Captions, CaptionsOff, Coins, Headphones, Mic, MicOff, Repeat2, Timer, Volume2, WifiOff } from "lucide-react";
import { CREDIT_MINUTES } from "@/lib/plans";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Orb } from "@/components/brand/Orb";
import { NOT_AFFILIATED } from "@/lib/companies";
import { canRejoin, roundLabel, type Round } from "@/lib/round";
import type { Interview } from "@/lib/interview-stats";
import { cn } from "@/lib/utils";

type ConnectionDetails = { serverUrl: string; participantToken: string };

// If the interviewer agent hasn't joined by then, something is wrong (worker down, bad config).
const AGENT_JOIN_TIMEOUT_MS = 20_000;
// Interviews created before company rounds (must match LEGACY_MINUTES in the agent).
const LEGACY_MAX_MINUTES = 20;
// Must match END_RPC in agent/src/main.ts.
const END_RPC = "cognihire.end";

const fmt = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

export default function VoiceInterview({ interview, onCancel }: { interview: Interview; onCancel: () => void }) {
  const [details, setDetails] = useState<ConnectionDetails | null>(null);
  const [starting, setStarting] = useState(false);
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [needsCredits, setNeedsCredits] = useState(false);
  const finishDroppedRound = useMutation(api.interviews.finishDroppedRound);
  const wallet = useQuery(api.billing.getMyWallet);
  // Set when we tear the room down because of an error, so the resulting
  // disconnect isn't treated as the candidate finishing the interview.
  const failedRef = useRef(false);

  const round = interview.round;
  const maxMinutes = round?.minutes ?? LEGACY_MAX_MINUTES;
  const rejoinable = canRejoin(interview);

  useEffect(() => {
    if (!ended) return;
    // The agent sets status back to "pending" if the candidate never spoke.
    if (interview.status === "pending") {
      setEnded(false);
      setError("We didn’t hear any answers in that session. Check your microphone and try again.");
    }
    // A company round that dropped stays in progress so it can be rejoined.
    if (interview.status === "in-progress" && interview.voiceDisconnectedAt) {
      setEnded(false);
    }
  }, [ended, interview.status, interview.voiceDisconnectedAt]);

  const fail = (message: string) => {
    failedRef.current = true;
    setDetails(null);
    setError(message);
  };

  const start = async () => {
    setStarting(true);
    setError(null);
    setNeedsCredits(false);
    failedRef.current = false;
    try {
      const res = await axios.post("/api/livekit-token", { interviewId: interview._id });
      setDetails(res.data);
    } catch (e: any) {
      setNeedsCredits(e?.response?.data?.code === "NO_CREDITS");
      setError(e?.response?.data?.error || "Could not start the voice interview.");
    } finally {
      setStarting(false);
    }
  };

  const finishNow = async () => {
    setFinishing(true);
    try {
      await finishDroppedRound({ interviewId: interview._id as Id<"interviews"> });
    } catch (e) {
      console.error(e);
      setFinishing(false);
    }
  };

  const handleEnd = () => {
    if (failedRef.current) return;
    setDetails(null);
    setEnded(true);
  };

  if (ended) {
    return (
      <DarkShell>
        <div className="flex flex-col items-center py-16 text-center">
          <Orb size={90} state="thinking" />
          <h2 className="font-display -mt-4 text-3xl text-[#FBF7F0]">Wrapping up your interview…</h2>
          <p className="mt-3 text-[15px] text-[#9C96A8]">Your feedback report will appear here in a moment.</p>
        </div>
      </DarkShell>
    );
  }

  if (!details) {
    const usedSec = interview.voiceUsedSec ?? interview.durationSec ?? 0;
    return (
      <div className="relative overflow-hidden rounded-[36px] border border-line bg-card p-7 shadow-lift sm:p-10">
        <div className="pointer-events-none absolute -top-16 -right-16 size-72 rounded-full bg-sky blur-[80px] dark:bg-sky-deep/25" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            {!rejoinable && (
              <button onClick={onCancel} className="flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-4" /> Choose a different mode
              </button>
            )}
            <p className="mt-6 font-mono text-[11px] tracking-[0.18em] text-coral uppercase">
              {roundLabel(round) ?? "Voice interview"}
            </p>

            {rejoinable ? (
              <>
                <h2 className="font-display mt-2 text-4xl">Rejoin your round</h2>
                <p className="mt-4 flex items-start gap-3 text-[15px] text-muted-foreground">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-butter text-[#8A6D1F]">
                    <WifiOff className="size-[18px]" />
                  </span>
                  <span className="pt-1.5">
                    Your connection dropped {usedSec ? `at ${fmt(usedSec)}` : ""}. Rejoin within 10 minutes to pick up where you
                    left off, with about {Math.max(1, Math.round((maxMinutes * 60 - usedSec) / 60))} minutes left.
                  </span>
                </p>
              </>
            ) : (
              <>
                <h2 className="font-display mt-2 text-4xl">Before you start</h2>
                <ul className="mt-6 space-y-4">
                  {[
                    { icon: Headphones, text: "Use headphones so the interviewer doesn’t hear itself." },
                    { icon: Volume2, text: "Find a quiet spot. Your browser will ask for microphone access." },
                    { icon: Timer, text: `Up to ${maxMinutes} minutes. End anytime, or ask it to repeat a question.` },
                  ].map((t) => (
                    <li key={t.text} className="flex items-start gap-3 text-[15px]">
                      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-soft text-sky-ink">
                        <t.icon className="size-[18px]" />
                      </span>
                      <span className="pt-1.5 text-muted-foreground">{t.text}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {!rejoinable && <CostLine wallet={wallet} minutes={maxMinutes} alreadyPaid={!!interview.voiceCharge} />}
            {error && (
              <p className="mt-6 rounded-2xl bg-coral-soft px-4 py-3 text-[14px] text-coral-ink">
                {error}{" "}
                {needsCredits && (
                  <Link href="/pricing" className="font-semibold underline">
                    Get credits
                  </Link>
                )}
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="coral" size="lg" onClick={start} disabled={starting || finishing}>
                {starting ? "Connecting…" : rejoinable ? "Rejoin →" : "Start voice interview →"}
              </Button>
              {rejoinable && (
                <Button variant="outline" size="lg" onClick={finishNow} disabled={starting || finishing}>
                  {finishing ? "Ending…" : "End and get feedback"}
                </Button>
              )}
            </div>
            {round && round.companyId !== "general" && <p className="mt-5 text-[12px] text-subtle">{NOT_AFFILIATED(round.companyName)}</p>}
          </div>
          <div className="hidden md:block">
            <Orb size={110} state="listening" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <LiveKitRoom
      serverUrl={details.serverUrl}
      token={details.participantToken}
      connect
      audio
      video={false}
      onDisconnected={handleEnd}
      onMediaDeviceFailure={() => fail("We couldn’t access your microphone. Allow microphone access in your browser and try again.")}
      onError={(e) => {
        console.error(e);
        fail("The connection failed. Please try again.");
      }}
    >
      <Room
        jobTitle={interview.jobTitle}
        round={round}
        maxMinutesFallback={maxMinutes}
        questionCount={interview.questions.length}
        transcript={interview.transcript}
        onAgentTimeout={() => fail("The interviewer couldn’t join. Please try again in a moment.")}
      />
      <RoomAudioRenderer />
    </LiveKitRoom>
  );
}

type Wallet = ReturnType<typeof useQuery<typeof api.billing.getMyWallet>>;

/** What starting this round will use, shown before the candidate starts. */
function CostLine({ wallet, minutes, alreadyPaid }: { wallet: Wallet; minutes: number; alreadyPaid: boolean }) {
  if (!wallet || alreadyPaid) return null;
  const needed = Math.max(1, Math.round(minutes / CREDIT_MINUTES));
  let text: string;
  let warn = false;
  if (!wallet.enforced) text = "Free during early access.";
  else if (wallet.credits >= needed) text = `Uses ${needed} ${needed === 1 ? "credit" : "credits"}. You have ${wallet.credits}.`;
  else if (wallet.freeVoiceAvailable) text = `Uses your free ${wallet.freeVoiceMinutes}-minute trial (the round stops after ${wallet.freeVoiceMinutes} minutes).`;
  else {
    text = `This round needs ${needed} ${needed === 1 ? "credit" : "credits"}. You have ${wallet.credits}.`;
    warn = true;
  }
  return (
    <p className={cn("mt-6 flex items-center gap-2 text-[14px]", warn ? "text-coral-ink" : "text-sky-ink")}>
      <Coins className="size-4 shrink-0" />
      {text}
      {warn && (
        <Link href="/pricing" className="font-semibold underline">
          Get credits
        </Link>
      )}
    </p>
  );
}

function DarkShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("dark relative overflow-hidden rounded-[36px] bg-[#14131E] p-5 text-[#F3EEE6] shadow-soft sm:p-8", className)}>
      <div className="pointer-events-none absolute top-10 left-[15%] size-[420px] rounded-full bg-coral/20 blur-[110px]" />
      <div className="pointer-events-none absolute right-0 bottom-0 size-80 rounded-full bg-[#6FA8E8]/12 blur-[100px]" />
      <div className="relative">{children}</div>
    </div>
  );
}

const STATUS: Record<string, { title: string; hint: string }> = {
  listening: { title: "Listening…", hint: "Take your time. I’ll wait while you think." },
  thinking: { title: "Thinking…", hint: "One moment." },
  speaking: { title: "Speaking", hint: "You can interrupt anytime." },
  initializing: { title: "Joining…", hint: "Your interviewer is getting ready." },
  idle: { title: "Ready", hint: "Say hello to get started." },
};

type TranscriptEntry = { role: string; text: string; ts: number; tag?: string };

function Room({
  jobTitle,
  round,
  maxMinutesFallback,
  questionCount,
  transcript,
  onAgentTimeout,
}: {
  jobTitle?: string;
  round?: Round;
  maxMinutesFallback: number;
  questionCount: number;
  transcript?: TranscriptEntry[];
  onAgentTimeout: () => void;
}) {
  const room = useRoomContext();
  const { state, audioTrack, agent, agentAttributes } = useVoiceAssistant();
  const { isMicrophoneEnabled, localParticipant } = useLocalParticipant();
  const level = useTrackVolume(audioTrack);
  const [now, setNow] = useState(() => Date.now());
  const [localStart] = useState(() => Date.now());
  const [captions, setCaptions] = useState(true);
  const [repeatSent, setRepeatSent] = useState(false);
  const [ending, setEnding] = useState(false);
  const transcriptEnd = useRef<HTMLDivElement>(null);
  const onAgentTimeoutRef = useRef(onAgentTimeout);
  onAgentTimeoutRef.current = onAgentTimeout;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (agent) return;
    const id = setTimeout(() => onAgentTimeoutRef.current(), AGENT_JOIN_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [agent]);

  useEffect(() => {
    transcriptEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [transcript?.length]);

  const attr = (k: string) => agentAttributes?.[`cognihire.${k}`];
  const maxMinutes = Number(attr("max_minutes")) || maxMinutesFallback;
  const startedAt = Number(attr("started_at")) || localStart;
  const elapsed = (now - startedAt) / 1000;

  // Progress: phases for rounds, question estimate for older interviews.
  const phaseIndex = Number(attr("phase"));
  const currentPhase = round && Number.isInteger(phaseIndex) ? phaseIndex : null;
  const phaseLeft = Number(attr("phase_ends_at")) ? (Number(attr("phase_ends_at")) - now) / 1000 : null;
  const rawQuestion = Number(attr("question"));
  const currentQuestion = !round && Number.isInteger(rawQuestion) && rawQuestion >= 0 ? rawQuestion : null;

  const lastInterviewerLine = [...(transcript ?? [])].reverse().find((t) => t.role === "interviewer")?.text;
  const status = agent ? (STATUS[state] ?? STATUS.idle) : { title: "Joining…", hint: "Your interviewer is on the way." };
  const orbState = state === "speaking" ? "speaking" : state === "listening" ? "listening" : state === "thinking" ? "thinking" : "idle";

  const repeat = async () => {
    try {
      await localParticipant.sendText("Could you please repeat the last question?", { topic: "lk.chat" });
      setRepeatSent(true);
      setTimeout(() => setRepeatSent(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const endInterview = async () => {
    setEnding(true);
    // Tell the agent this is a deliberate end, so it's scored now rather than kept open for rejoining.
    if (agent) {
      try {
        await localParticipant.performRpc({ destinationIdentity: agent.identity, method: END_RPC, payload: "", responseTimeout: 3000 });
      } catch (e) {
        console.warn("end rpc failed", e);
      }
    }
    room.disconnect();
  };

  const progressLabel = round
    ? currentPhase == null
      ? "GETTING STARTED"
      : `${round.phases[currentPhase]?.title ?? ""}${phaseLeft != null ? ` · ${fmt(phaseLeft)} LEFT` : ""}`
    : currentQuestion == null
      ? "GETTING STARTED"
      : `QUESTION ${Math.min(currentQuestion + 1, questionCount)} OF ${questionCount}`;

  return (
    <DarkShell>
      {/* top bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl">{jobTitle || "Mock interview"}</h2>
          <p className="text-[12.5px] text-[#9C96A8]">{roundLabel(round, { minutes: false }) ?? "Mock interview"} · Voice</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-2 rounded-full bg-white/8 px-4 py-2 font-mono text-[12.5px] text-peach">
            <span className="size-2 animate-pulse rounded-full bg-coral" />
            {fmt(elapsed)} / {fmt(maxMinutes * 60)}
          </span>
          <button
            onClick={endInterview}
            disabled={ending}
            className="rounded-full border border-[#5A2A26] px-4 py-2 text-[13px] font-semibold text-[#FF8A6B] transition hover:bg-[#3B2320] disabled:opacity-60"
          >
            {ending ? "Ending…" : "End interview"}
          </button>
        </div>
      </div>

      {/* progress */}
      <div className="mt-6 flex items-center gap-4">
        <p className="max-w-[45%] shrink-0 truncate font-mono text-[10.5px] tracking-[0.15em] text-[#9C96A8] uppercase">{progressLabel}</p>
        <div className="flex flex-1 gap-1.5">
          {round
            ? round.phases.map((p, i) => (
                <span
                  key={p.id}
                  title={p.title}
                  style={{ flexGrow: p.minutes }}
                  className={cn(
                    "h-1.5 basis-0 rounded-full transition-colors",
                    currentPhase != null && i < currentPhase ? "bg-coral" : currentPhase === i ? "bg-peach" : "bg-white/10"
                  )}
                />
              ))
            : Array.from({ length: questionCount }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors",
                    currentQuestion != null && i < currentQuestion ? "bg-coral" : currentQuestion === i ? "bg-peach" : "bg-white/10"
                  )}
                />
              ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* stage */}
        <div className="flex flex-col items-center">
          <Orb size={150} state={orbState} level={level * 2} className="max-sm:scale-75" />
          <p className="font-display -mt-6 text-[30px] italic">{status.title}</p>
          <p className="mt-1 text-[14px] text-[#9C96A8]">{status.hint}</p>

          {captions && (
            <div className="mt-6 w-full max-w-xl rounded-3xl border border-white/8 bg-white/5 px-6 py-5">
              <p className="font-mono text-[10.5px] tracking-[0.15em] text-[#FF8A6B]">CURRENT QUESTION</p>
              <p className="font-display mt-2 text-[20px] leading-snug">
                {lastInterviewerLine ?? "Your interviewer will greet you in a moment."}
              </p>
            </div>
          )}

          <div className="mt-7 flex items-start gap-6">
            <ControlButton label={captions ? "Captions" : "Captions off"} onClick={() => setCaptions((c) => !c)}>
              {captions ? <Captions className="size-5" /> : <CaptionsOff className="size-5" />}
            </ControlButton>
            <ControlButton
              big
              label={isMicrophoneEnabled ? "Mute" : "Unmute"}
              onClick={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
              active={isMicrophoneEnabled}
            >
              {isMicrophoneEnabled ? <Mic className="size-6" /> : <MicOff className="size-6" />}
            </ControlButton>
            <ControlButton label={repeatSent ? "Asked!" : "Repeat"} onClick={repeat} disabled={!agent}>
              <Repeat2 className="size-5" />
            </ControlButton>
          </div>

          <StartAudio
            label="Tap to turn on the interviewer’s audio"
            className="mt-5 rounded-full bg-paper px-5 py-2.5 text-[13.5px] font-semibold text-ink"
          />
        </div>

        {/* transcript */}
        <div className="flex max-h-[560px] min-h-80 flex-col rounded-[28px] border border-white/8 bg-[#1A1926]/90 p-5">
          <div className="flex items-center justify-between border-b border-white/8 pb-4">
            <h3 className="font-display text-lg">Transcript</h3>
            <span className="flex items-center gap-1.5 rounded-full bg-[#3B2320] px-3 py-1 text-[11.5px] font-semibold text-[#FF8A6B]">
              <span className="size-1.5 rounded-full bg-coral" /> Live
            </span>
          </div>
          <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
            {(transcript ?? []).length === 0 && (
              <p className="pt-6 text-center text-[13.5px] text-[#7E7890]">The conversation will appear here.</p>
            )}
            {(transcript ?? []).map((t, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[88%] rounded-[18px] px-4 py-3",
                  t.role === "candidate" ? "ml-auto bg-[#3B2320] text-[#FFE6DE]" : "bg-[#24222F] text-[#EDE8F2]"
                )}
              >
                <p className="flex items-center gap-2 text-[10.5px] font-bold tracking-wider">
                  <span className={t.role === "candidate" ? "text-peach" : "text-[#FF8A6B]"}>
                    {t.role === "candidate" ? "YOU" : "INTERVIEWER"}
                  </span>
                  {t.tag === "followup" && (
                    <span className="rounded-full bg-sky px-2 py-0.5 text-[9.5px] tracking-normal text-sky-deep">↺ follow-up</span>
                  )}
                </p>
                <p className="mt-1 text-[13.5px] leading-relaxed">{t.text}</p>
              </div>
            ))}
            <div ref={transcriptEnd} />
          </div>
          <p className="mt-3 text-[12px] text-[#7E7890]">Tip: say “can you repeat that?” anytime.</p>
        </div>
      </div>
    </DarkShell>
  );
}

function ControlButton({
  children,
  label,
  onClick,
  big,
  active,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  big?: boolean;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={cn(
          "inline-flex items-center justify-center rounded-full transition hover:scale-105 disabled:opacity-40",
          big ? "size-[68px]" : "size-[52px]",
          big ? (active ? "bg-paper text-ink" : "bg-coral text-white") : "bg-white/10 text-[#EDE8F2]"
        )}
      >
        {children}
      </button>
      <span className="text-[11.5px] text-[#9C96A8]">{label}</span>
    </div>
  );
}
