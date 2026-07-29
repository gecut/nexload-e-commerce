FROM node:24.16.0-bookworm-slim AS prepare
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.26.0 --activate && pnpm add -g turbo@2.9.16
COPY . .
RUN turbo prune api --docker

FROM node:24.16.0-bookworm-slim AS dependencies
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.26.0 --activate
COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile
COPY --from=prepare /app/out/full/ .

FROM oven/bun:1.3.5-slim AS builder
WORKDIR /app
COPY --from=dependencies /app/ .
RUN bun build apps/api/src/index.ts --outdir dist --target bun --format esm --splitting --minify

FROM oven/bun:1.3.5-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3002
ENV HOSTNAME=0.0.0.0
COPY --from=builder --chown=bun:bun /app/dist/ ./
USER bun
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD bun -e "fetch('http://127.0.0.1:' + (process.env.PORT || '3002') + '/health/liveness').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["bun", "/app/index.js"]
