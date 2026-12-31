# CI passes the ghcr.io mirrors of these images (see .github/workflows/mirror-base-images.yml), so a
# build does not depend on Docker Hub's anonymous pull limit. Local builds use Docker Hub.
ARG NODE_IMAGE=node:24.24.0-alpine
FROM ${NODE_IMAGE} AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

WORKDIR /app

RUN apk add --no-cache libc6-compat python3 make g++ pkgconf vips-dev
RUN corepack enable && corepack prepare pnpm@10.26.0 --activate

# --- Prune Monorepo ---
FROM base AS prepare

RUN pnpm add -g turbo@2.11.13

COPY . .

RUN turbo prune cms --docker

# --- Build CMS Application ---
FROM base AS builder

COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/pnpm-lock.yaml ./pnpm-lock.yaml

RUN pnpm install --frozen-lockfile

COPY --from=prepare /app/out/full/ .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Build-only placeholders: the SMS and payment plugins validate their options while Next.js collects page
# data. Nothing here is a secret and none of it reaches the runtime image; the real values come from the
# container environment.
RUN SMS_SERVICE_TOKEN=build-only-placeholder-not-a-secret-0000 \
    PAYMENT_SERVICE_TOKEN=build-only-placeholder-not-a-secret-0000 \
    NEXLOAD_SEAL_PUBLIC_KEY='-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VuAyEAHk5fuHxeq6z4gupVzVrdl32c4qxkixb8HNhqV84yxSg=\n-----END PUBLIC KEY-----' \
    pnpm exec turbo run build --filter cms --cache= --ui stream

# --- Runtime ---
FROM ${NODE_IMAGE} AS runtime

RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@10.26.0 --activate

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME=0.0.0.0
# src/modules/health/shutdown.service.ts ends the process: Next.js alone would drop the messages to the storefront that still wait.
ENV NEXT_MANUAL_SIG_HANDLE=1

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
# The uploads: public pictures, and the private photos of returns. A new volume that is mounted here
# takes the owner of the folder.
RUN mkdir -p /app/apps/cms/media /app/apps/cms/private && chown -R nextjs:nodejs /app/apps

# Next.js standalone distribution
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/.next/static ./apps/cms/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/public ./apps/cms/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/public /app/public

# The same image runs the Payload CLI: the migrations and the seed levels essential and catalog
COPY --from=builder --chown=nextjs:nodejs /app/package.json /app/pnpm-workspace.yaml /app/pnpm-lock.yaml ./
COPY --from=builder --chown=nextjs:nodejs /app/packages ./packages
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/package.json /app/apps/cms/tsconfig.json ./apps/cms/
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/src ./apps/cms/src
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/scripts/seed ./apps/cms/scripts/seed
COPY --from=builder --chown=nextjs:nodejs /app/apps/cms/node_modules ./apps/cms/node_modules
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules

USER nextjs

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || '3001') + '/api/health/livez').then((r) => { if (!r.ok) process.exit(1); }).catch(() => process.exit(1));"

CMD ["node", "apps/cms/server.js"]
