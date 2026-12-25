# syntax=docker/dockerfile:1
# Based on LiveKit's agent-starter-node Dockerfile, adapted for npm.
ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-slim AS base

# The LiveKit native core reads the system CA bundle at runtime.
RUN apt-get update -qq && apt-get install --no-install-recommends -y ca-certificates && rm -rf /var/lib/apt/lists/*

FROM base AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
# Pre-download model files (turn detector, etc.) so jobs start fast.
RUN npx livekit-agents download-files
COPY . .
RUN npm prune --omit=dev

FROM base
ARG UID=10001
RUN adduser --disabled-password --gecos "" --home "/app" --shell "/sbin/nologin" --uid "${UID}" appuser
WORKDIR /app
COPY --from=build --chown=appuser:appuser /app /app
USER appuser
ENV NODE_ENV=production
# Node as PID 1 so SIGTERM reaches the worker and active interviews can drain.
CMD [ "node", "src/main.ts", "start" ]
