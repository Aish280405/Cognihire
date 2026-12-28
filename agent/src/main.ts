import { type JobContext, ServerOptions, cli, defineAgent, inference, log, llm, voice } from '@livekit/agents';
import * as cartesia from '@livekit/agents-plugin-cartesia';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import * as google from '@livekit/agents-plugin-google';
import { RoomEvent } from '@livekit/rtc-node';
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { computeSchedule, phaseAt, upcomingBoundaries } from './phases.ts';
import { createQuestionTracker } from './progress.ts';
import {
  type InterviewContext,
  type RoundPlan,
  WRAP_UP_NOTE,
  buildInstructions,
  buildRoundInstructions,
  phaseNote,
} from './prompt.ts';

dotenv.config({ path: '.env.local' });

// Must match AGENT_NAME in app/api/livekit-token/route.ts
const AGENT_NAME = 'cognihire-interviewer';
// Upper limit for any round. Interviews created before company rounds use LEGACY_MINUTES.
const MAX_MINUTES_CAP = Number(process.env.MAX_INTERVIEW_MINUTES ?? 60);
const LEGACY_MINUTES = Math.min(20, MAX_MINUTES_CAP);
const WRAP_UP_MINUTES = 2;
// The browser calls this before leaving, so "End interview" isn't mistaken for a dropped connection.
const END_RPC = 'cognihire.end';
// How much of the earlier conversation to replay into the model when a round resumes.
const RESUME_TURNS = 60;

type TranscriptEntry = { role: string; text: string; ts: number; tag?: string };

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

function parseMetadata(raw: string): { interviewId: string; candidateName: string } {
  const data = JSON.parse(raw || '{}');
  if (typeof data.interviewId !== 'string' || !data.interviewId) {
    throw new Error('Job metadata is missing interviewId');
  }
  return {
    interviewId: data.interviewId,
    candidateName: typeof data.candidateName === 'string' ? data.candidateName : '',
  };
}

export default defineAgent({
  entry: async (ctx: JobContext) => {
    const room = ctx.job.room?.name;
    if (!room) throw new Error('Job has no room');
    const logger = log().child({ room });
    const { interviewId, candidateName } = parseMetadata(ctx.job.metadata);
    const agentSecret = requireEnv('AGENT_SECRET');
    const convex = new ConvexHttpClient(requireEnv('CONVEX_URL'));

    const interview = (await convex.query(anyApi.voice.getInterviewForAgent, {
      interviewId,
      agentSecret,
    })) as (InterviewContext & { status: string; round: RoundPlan | null; maxMinutes: number | null }) | null;

    if (!interview || interview.status === 'completed') {
      logger.warn({ interviewId }, 'interview not found or already completed');
      ctx.shutdown('interview_unavailable');
      return;
    }

    const start = (await convex.mutation(anyApi.voice.startVoiceSession, { interviewId, agentSecret, room })) as {
      resumed: boolean;
      usedSec: number;
      transcript: TranscriptEntry[];
    };
    const sessionStartedAt = Date.now();
    const round = interview.round;
    const roundMinutes = round ? Math.min(round.minutes, MAX_MINUTES_CAP) : LEGACY_MINUTES;
    // The free trial caps the session (e.g. 5 minutes of a 30-minute round).
    const isTrial = !!interview.maxMinutes && interview.maxMinutes < roundMinutes;
    const maxMinutes = isTrial ? interview.maxMinutes! : roundMinutes;
    const usedSec = start.resumed ? start.usedSec : 0;
    const remainingSec = Math.max(30, maxMinutes * 60 - usedSec);
    logger.info({ interviewId, resumed: start.resumed, usedSec, maxMinutes }, 'session starting');

    // Convex writes run one at a time, in order, so the transcript keeps turn order
    // and the final write waits for all earlier ones.
    let writes: Promise<unknown> = Promise.resolve();
    const enqueue = (fn: () => Promise<unknown>) => {
      writes = writes.then(fn).catch((err) => logger.error({ err }, 'convex write failed'));
      return writes;
    };

    const timers: NodeJS.Timeout[] = [];
    let closeReason: string | undefined;
    let finished = false;
    ctx.addShutdownCallback(async () => {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      await enqueue(() =>
        convex.mutation(anyApi.voice.finishVoiceSession, {
          interviewId,
          agentSecret,
          room,
          durationSec: (Date.now() - sessionStartedAt) / 1000,
          ...(closeReason ? { reason: closeReason } : {}),
        }),
      );
    });

    const geminiModel = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
    const session = new voice.AgentSession({
      stt: new deepgram.STT({
        model: 'nova-3',
        language: 'en',
        apiKey: requireEnv('DEEPGRAM_API_KEY'),
      }),
      llm: new google.LLM({
        model: geminiModel,
        apiKey: requireEnv('GEMINI_API_KEY'),
        temperature: 0.6,
        // Thinking adds latency to every turn; an interviewer doesn't need it.
        ...(geminiModel.startsWith('gemini-2.5-flash') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      }),
      tts: new cartesia.TTS({
        apiKey: requireEnv('CARTESIA_API_KEY'),
        ...(process.env.CARTESIA_VOICE_ID ? { voice: process.env.CARTESIA_VOICE_ID } : {}),
      }),
      turnHandling: {
        turnDetection: new inference.TurnDetector(),
      },
    });

    // ---- Progress shown in the browser (participant attributes) ----
    const schedule = round ? computeSchedule(round.phases) : [];
    let currentPhase = round ? phaseAt(schedule, usedSec) : -1;
    let phaseAsked = 0; // interviewer questions asked in the current phase, for follow-up tags
    const tracker = round ? null : createQuestionTracker(interview.questions.map((q) => q.question));

    const publishAttributes = () => {
      const attrs: Record<string, string> = {
        'cognihire.max_minutes': String(maxMinutes),
        // Wall-clock start of the round, adjusted for time used in earlier sessions.
        'cognihire.started_at': String(sessionStartedAt - usedSec * 1000),
      };
      if (round) {
        const s = schedule[currentPhase]!;
        attrs['cognihire.phase'] = String(currentPhase);
        attrs['cognihire.phase_ends_at'] = String(sessionStartedAt + (s.endSec - usedSec) * 1000);
      } else {
        attrs['cognihire.question'] = String(tracker!.current);
      }
      return ctx.room.localParticipant?.setAttributes(attrs).catch((err) => logger.warn({ err }, 'failed to set attributes'));
    };

    session.on(voice.AgentSessionEventTypes.ConversationItemAdded, (ev) => {
      const item = ev.item;
      if (!(item instanceof llm.ChatMessage)) return;
      if (item.role !== 'user' && item.role !== 'assistant') return;
      const text = item.textContent?.trim();
      if (!text) return;
      let tag: string | undefined;
      if (item.role === 'assistant') {
        if (tracker) {
          const seen = tracker.observe(text);
          tag = seen.tag;
          if (seen.changed) publishAttributes();
        } else if (text.includes('?')) {
          tag = phaseAsked > 0 ? 'followup' : 'question';
          phaseAsked++;
        }
      }
      const entry = {
        role: item.role === 'user' ? 'candidate' : 'interviewer',
        text,
        ts: Date.now(),
        ...(tag ? { tag } : {}),
      };
      enqueue(() => convex.mutation(anyApi.voice.appendTranscript, { interviewId, agentSecret, room, entry }));
    });

    // When the session ends for any reason (candidate left, interview ended, error), end the job.
    session.on(voice.AgentSessionEventTypes.Close, (ev) => {
      closeReason ??= String(ev.reason);
      logger.info({ reason: closeReason }, 'session closed');
      ctx.shutdown(closeReason);
    });

    // ---- Instructions ----
    const trialNote = isTrial
      ? `\n\n# Free trial\nThis is a free ${maxMinutes}-minute trial of the round. Do a brief introduction and one main question with one or two follow-ups, then close the interview. Do not mention credits or pricing.`
      : '';
    const baseInstructions =
      (round ? buildRoundInstructions(interview, round, candidateName) : buildInstructions(interview, candidateName, maxMinutes)) +
      trialNote;
    let wrappingUp = false;
    const composeInstructions = (resumedNote = false) =>
      baseInstructions + (round ? phaseNote(round, currentPhase, resumedNote) : '') + (wrappingUp ? WRAP_UP_NOTE : '');

    // On resume, replay the earlier conversation so the interviewer continues naturally.
    let chatCtx: llm.ChatContext | undefined;
    if (start.resumed && start.transcript.length) {
      chatCtx = llm.ChatContext.empty();
      for (const t of start.transcript.slice(-RESUME_TURNS)) {
        chatCtx.addMessage({ role: t.role === 'candidate' ? 'user' : 'assistant', content: t.text });
      }
    }

    const agent = new voice.Agent({
      instructions: composeInstructions(start.resumed),
      ...(chatCtx ? { chatCtx } : {}),
      tools: [
        llm.tool({
          name: 'end_interview',
          description:
            'End the interview. Call this only after you have thanked the candidate and said goodbye.',
          execute: async (_args, { ctx: runCtx }) => {
            // Let the goodbye finish playing, then close the session.
            await runCtx.waitForPlayout();
            closeReason = 'interview_complete';
            runCtx.session.shutdown({ drain: true, reason: 'interview_complete' });
            return 'The interview has ended.';
          },
        }),
      ],
    });
    const refreshInstructions = () =>
      agent.updateInstructions(composeInstructions()).catch((err) => logger.error({ err }, 'failed to update instructions'));

    await session.start({ agent, room: ctx.room });
    await ctx.connect();
    publishAttributes();

    ctx.room.localParticipant?.registerRpcMethod(END_RPC, async () => {
      closeReason = 'user_ended';
      session.shutdown({ reason: 'user_ended' });
      return 'ok';
    });

    // The SDK only closes the session when the candidate leaves on purpose. A network
    // drop would otherwise leave the interviewer talking to an empty room until the
    // time limit. Close on any departure; company rounds can then be rejoined.
    ctx.room.on(RoomEvent.ParticipantDisconnected, () => {
      if (closeReason) return;
      closeReason = 'participant_disconnected';
      session.shutdown({ reason: 'participant_disconnected' });
    });

    if (start.resumed) {
      session.generateReply({
        instructions: `The candidate just rejoined after a dropped connection. Welcome them back in one short sentence, then continue the current part of the interview from where you left off. Do not restart the interview.`,
      });
    } else {
      session.generateReply({
        instructions: `Greet the candidate${candidateName ? ` by name (${candidateName})` : ''}, introduce yourself as their Cognihire interviewer${
          round && round.companyId !== 'general' ? ` for a practice round in the style of ${round.companyName}` : ''
        }, say the interview will take up to ${maxMinutes} minutes and they can ask you to repeat a question anytime. Then ask the first question.`,
      });
    }

    // ---- Timers: phase changes, wrap-up, hard stop ----
    if (round) {
      for (const b of upcomingBoundaries(schedule, usedSec)) {
        timers.push(
          setTimeout(() => {
            currentPhase = b.index;
            phaseAsked = 0;
            refreshInstructions();
            publishAttributes();
          }, b.delaySec * 1000),
        );
      }
    }
    timers.push(
      setTimeout(() => {
        wrappingUp = true;
        refreshInstructions();
      }, Math.max(0, remainingSec - WRAP_UP_MINUTES * 60) * 1000),
      setTimeout(async () => {
        try {
          closeReason = 'time_limit';
          session.interrupt();
          const goodbye = session.say(
            "We've reached the time limit for this session. Thank you for your time. Your feedback report will appear on screen shortly. Goodbye!",
            { allowInterruptions: false },
          );
          await goodbye.waitForPlayout();
        } finally {
          session.shutdown({ reason: 'time_limit' });
        }
      }, remainingSec * 1000),
    );
  },
});

cli.runApp(
  new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    agentName: AGENT_NAME,
  }),
);
