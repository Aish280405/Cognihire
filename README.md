This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Auth (Clerk + Convex)

Convex functions read the signed-in user from the verified Clerk token (`ctx.auth`), never from arguments. Interviews are owned by the Clerk user ID (`userId`). Older interviews without a `userId` are matched by the `email` claim.

One-time setup per Clerk instance:

1. In the Clerk Dashboard, open [Convex integration setup](https://dashboard.clerk.com/apps/setup/convex) and select **Activate Convex integration**.
2. In Clerk Dashboard > **Sessions** > **Claims**, add the email claim so older interviews stay visible:
   ```json
   { "email": "{{user.primary_email_address}}" }
   ```
3. Set the Clerk Frontend API URL on Convex (already done for the dev deployment):
   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-instance>.clerk.accounts.dev
   ```
   For production, use `npx convex env --prod set ...` with the `https://clerk.<your-domain>` URL, then `npx convex deploy`.

## Voice interviews (LiveKit)

Voice interviews have three parts:

- `app/api/livekit-token` checks the Clerk user owns the interview, then issues a LiveKit token that dispatches the `cognihire-interviewer` agent into a new room.
- `agent/` is a separate Node worker (LiveKit Agents) that runs the conversation: Deepgram (speech-to-text), Gemini (LLM), Cartesia (voice). It writes the transcript to Convex as the interview runs and enforces the time limit.
- `convex/voice.ts` holds the agent-only functions, protected by a shared `AGENT_SECRET`.

When a session ends, the interview page sends the transcript to `/api/generate_feedback` and saves the ratings.

### Setup

1. Create free accounts: [LiveKit Cloud](https://cloud.livekit.io), [Deepgram](https://console.deepgram.com), [Cartesia](https://play.cartesia.ai).
2. Generate a shared secret, for example `openssl rand -hex 32`, and set it on Convex:
   ```bash
   npx convex env set AGENT_SECRET <secret>
   ```
3. Add to the root `.env.local` (LiveKit Cloud > Settings > API keys):
   ```
   LIVEKIT_URL=wss://your-project.livekit.cloud
   LIVEKIT_API_KEY=...
   LIVEKIT_API_SECRET=...
   ```
4. Copy `agent/env.example` to `agent/.env.local` and fill it in. `CONVEX_URL` is the same as `NEXT_PUBLIC_CONVEX_URL`, and `AGENT_SECRET` is the value from step 2.
5. Run everything locally, each in its own terminal:
   ```bash
   npx convex dev
   npm run dev
   cd agent && npm install && npm run download-files && npm run dev
   ```

### Deploy the agent

With the [LiveKit CLI](https://docs.livekit.io/home/cli/) (`brew install livekit-cli`), from `agent/`:

```bash
lk cloud auth
lk agent create --secrets-file .env.local   # first time only
lk agent deploy                              # later updates
```

LiveKit Cloud injects `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` itself. Also add the three `LIVEKIT_*` variables to your Vercel project.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
