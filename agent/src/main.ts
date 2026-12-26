import { type JobContext, ServerOptions, cli, defineAgent, inference, log, llm, voice } from '@livekit/agents';
import * as cartesia from '@livekit/agents-plugin-cartesia';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import * as google from '@livekit/agents-plugin-google';
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createQuestionTracker } from './progress.ts';
import { type InterviewContext, WRAP_UP_NOTE, buildInstructions } from './prompt.ts';

dotenv.config({ path: '.env.local' });

// Must match AGENT_NAME in app/api/livekit-token/route.ts
const AGENT_NAME = 'cognihire-interviewer';
const MAX_MINUTES = Number(process.env.MAX_INTERVIEW_MINUTES ?? 20);
const WRAP_UP_MINUTES = 2;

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
    })) as (InterviewContext & { status: string }) | null;

    if (!interview || interview.status === 'completed') {
      logger.warn({ interviewId }, 'interview not found or already completed');
      ctx.shutdown('interview_unavailable');
      return;
    }

    await convex.mutation(anyApi.voice.startVoiceSession, { interviewId, agentSecret, room });
    const startedAt = Date.now();

    // Convex writes run one at a time, in order, so the transcript keeps turn order
    // and the final write waits for all earlier ones.
    let writes: Promise<unknown> = Promise.resolve();
    const enqueue = (fn: () => Promise<unknown>) => {
      writes = writes.then(fn).catch((err) => logger.error({ err }, 'convex write failed'));
      return writes;
    };

    const timers: NodeJS.Timeout[] = [];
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
          durationSec: (Date.now() - startedAt) / 1000,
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

    // Published to the browser as participant attributes for the progress bar and timer.
    const tracker = createQuestionTracker(interview.questions.map((q) => q.question));
    const publishAttributes = () =>
      ctx.room.localParticipant
        ?.setAttributes({
          'cognihire.max_minutes': String(MAX_MINUTES),
          'cognihire.question': String(tracker.current),
        })
        .catch((err) => logger.warn({ err }, 'failed to set attributes'));

    session.on(voice.AgentSessionEventTypes.ConversationItemAdded, (ev) => {
      const item = ev.item;
      if (!(item instanceof llm.ChatMessage)) return;
      if (item.role !== 'user' && item.role !== 'assistant') return;
      const text = item.textContent?.trim();
      if (!text) return;
      let tag: string | undefined;
      if (item.role === 'assistant') {
        const seen = tracker.observe(text);
        tag = seen.tag;
        if (seen.changed) publishAttributes();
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
      logger.info({ reason: ev.reason }, 'session closed');
      ctx.shutdown(String(ev.reason));
    });

    const instructions = buildInstructions(interview, candidateName, MAX_MINUTES);
    const agent = new voice.Agent({
      instructions,
      tools: [
        llm.tool({
          name: 'end_interview',
          description:
            'End the interview. Call this only after you have thanked the candidate and said goodbye.',
          execute: async (_args, { ctx: runCtx }) => {
            // Let the goodbye finish playing, then close the session.
            await runCtx.waitForPlayout();
            runCtx.session.shutdown({ drain: true, reason: 'interview_complete' });
            return 'The interview has ended.';
          },
        }),
      ],
    });

    await session.start({ agent, room: ctx.room });
    await ctx.connect();
    publishAttributes();

    session.generateReply({
      instructions: `Greet the candidate${candidateName ? ` by name (${candidateName})` : ''}, introduce yourself as their Cognihire interviewer, say the interview will take up to ${MAX_MINUTES} minutes and they can ask you to repeat a question anytime. Then ask the first question.`,
    });

    // Server-side time limit: ask the agent to wrap up, then hard stop.
    timers.push(
      setTimeout(() => {
        agent.updateInstructions(instructions + WRAP_UP_NOTE).catch((err) =>
          logger.error({ err }, 'failed to update instructions'),
        );
      }, (MAX_MINUTES - WRAP_UP_MINUTES) * 60_000),
      setTimeout(async () => {
        try {
          session.interrupt();
          const goodbye = session.say(
            "We've reached the time limit for this session. Thank you for your time. Your feedback report will appear on screen shortly. Goodbye!",
            { allowInterruptions: false },
          );
          await goodbye.waitForPlayout();
        } finally {
          session.shutdown({ reason: 'time_limit' });
        }
      }, MAX_MINUTES * 60_000),
    );
  },
});

cli.runApp(
  new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    agentName: AGENT_NAME,
  }),
);
