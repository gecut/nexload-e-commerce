# CI passes the ghcr.io mirrors of these images (see .github/workflows/mirror-base-images.yml), so a
# build does not depend on Docker Hub's anonymous pull limit. Local builds use Docker Hub.
ARG NODE_IMAGE=node:24.24.0-alpine
FROM ${NODE_IMAGE} AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

WORKDIR /app

RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@10.26.0 --activate

# --- Prune Monorepo ---
FROM base AS prepare

RUN pnpm add -g turbo@2.11.13

COPY . .

RUN turbo prune web --docker

# --- Build Web Application ---
FROM base AS builder

ARG NEXT_PUBLIC_API_URL=http://localhost:3002/rpc
# Statistics are off unless both are given.
ARG NEXT_PUBLIC_UMAMI_URL=
ARG NEXT_PUBLIC_UMAMI_WEBSITE_ID=
ARG BUILD_REV
# The canonical addresses in the pages of the image. The running container has it too, and renders the pages again with it.
ARG SITE_URL=http://localhost:3000

COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/pnpm-lock.yaml ./pnpm-lock.yaml

RUN pnpm install --frozen-lockfile

COPY --from=prepare /app/out/full/ .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_UMAMI_URL=$NEXT_PUBLIC_UMAMI_URL
ENV NEXT_PUBLIC_UMAMI_WEBSITE_ID=$NEXT_PUBLIC_UMAMI_WEBSITE_ID
ENV BUILD_REV=$BUILD_REV
ENV SITE_URL=$SITE_URL

RUN pnpm exec turbo run build --filter web --cache= --ui stream

# --- Runtime ---
FROM ${NODE_IMAGE} AS runtime

RUN apk add --no-cache libc6-compat

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public /app/public

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || '3000') + '/api/health/livez').then((r) => { if (!r.ok) process.exit(1); }).catch(() => process.exit(1));"

CMD ["node", "apps/web/server.js"]
