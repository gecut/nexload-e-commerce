# Nexload SDK adoption

This matrix records which `@nexload-sdk/*` package owns which concern in which workspace. Status values:

- **Adopted:** imported by the owner file today.
- **Planned:** not imported yet. The work is specified in `docs/superpowers/plans/2026-12-03-nexload-ecosystem-bigbang.md`.
- **Not applicable:** the package must not be used in that workspace.

SDK guides are in the SDK repository under [`docs/packages/`](https://github.com/gecut/nexload-sdk/tree/main/docs/packages): [overview](https://github.com/gecut/nexload-sdk/blob/main/docs/packages/OVERVIEW.md), [core primitives](https://github.com/gecut/nexload-sdk/blob/main/docs/packages/CORE-PRIMITIVES.md), [Payload suite](https://github.com/gecut/nexload-sdk/blob/main/docs/packages/PAYLOAD-SUITE.md), [healthcheck suite](https://github.com/gecut/nexload-sdk/blob/main/docs/packages/HEALTHCHECK-SUITE.md), [shared tools](https://github.com/gecut/nexload-sdk/blob/main/docs/packages/SHARED-TOOLS.md), [SEO](https://github.com/gecut/nexload-sdk/tree/main/docs/packages/seo).

`pnpm check-nexload-adoption` verifies the adopted owner files and lists the planned ones as warnings.

## Matrix

| Package (installed version) | Workspace | Status | Owner file | SDK guide |
| --- | --- | --- | --- | --- |
| `logger` (5.0.1) | `packages/observability` | Adopted | `packages/observability/src/modules/logging/logger.service.ts` | Core primitives |
| `logger` | `apps/*`, other packages | Not applicable (use `@repo/observability`) | — | Core primitives |
| `payload-schema` (3.0.0) | `packages/schema` | Adopted | `packages/schema/src/modules/*/*.entity.ts`, `packages/schema/src/modules/fields/semantic-fields.util.ts` | Payload suite |
| `payload-schema/payload` (3.0.0) | `apps/cms` | Adopted | `apps/cms/src/modules/*/*.collection.ts`, `*.global.ts` | Payload suite |
| `payload-fields` (4.1.0) | `packages/schema` | Adopted (`moneyField`, `jalaliDateField`, `slugField`) | `packages/schema/src/modules/fields/canonical-money.util.ts`, `packages/schema/src/modules/fields/canonical-slug.util.ts`, `packages/schema/src/modules/fields/semantic-fields.util.ts` | Payload suite |
| `payload-fields` (4.1.0) | `apps/cms` | Adopted | `apps/cms/src/modules/catalog/product.operations.ts`, `apps/cms/scripts/seed/seed-helpers.ts`, `apps/cms/src/app/(payload)/admin/importMap.js` (generated) | Payload suite |
| `payload-fields` Iranian factories, `payloadFieldsPlugin` | `packages/schema`, `apps/cms` | Planned | `packages/schema/src/modules/fields/semantic-fields.util.ts`, `apps/cms/src/payload.config.ts` | Payload suite |
| `payload-operations/server` (2.0.1) | `apps/cms` | Adopted | `apps/cms/src/payload.config.ts`, `apps/cms/src/modules/*/*.operations.ts` | Payload suite |
| `payload-operations/contract` (2.0.1) | `packages/contracts` | Adopted | `packages/contracts/src/modules/cms/cms.contract.ts` | Payload suite |
| `payload-operations/cms`, `/plugins/timeout` (2.0.1) | `apps/api` | Adopted | `apps/api/src/shared/lib/cms.adapter.ts` | Payload suite |
| `payload-operations/cms`, `/plugins/timeout` (2.0.1) | `apps/web` | Adopted | `apps/web/src/shared/lib/cms.adapter.server.ts` | Payload suite |
| `payload-editor` (2.0.0) | `apps/cms` | Adopted | `apps/cms/src/payload.config.ts`, `apps/cms/src/shared/lib/rich-text-editor.util.ts` | Payload suite |
| `payload-hooks` (3.1.0, installed) | `apps/cms` | Adopted (via `@nexload-sdk/payload-preset`) | `apps/cms/src/payload.config.ts` | Payload suite |
| `payload-preset` (1.1.0) | `apps/cms` | Adopted | `apps/cms/src/payload.config.ts` | Payload suite |
| `payload-revalidate` | `apps/cms` | Adopted (1.0.0) | `apps/cms/src/modules/integration/revalidation.adapter.ts` | Payload suite |
| `payload-revalidate/next` | `apps/web` | Adopted (1.0.0) | `apps/web/src/modules/content/revalidate.endpoint.server.ts` | Payload suite |
| `seo`, `seo/next` (1.0.0) | `apps/web` | Adopted (stage 1) | `apps/web/src/shared/lib/seo.service.server.ts`, `apps/web/src/modules/site-chrome/sitemap.service.server.ts`, `apps/web/src/modules/site-chrome/robots.service.server.ts`, `apps/web/src/shared/ui/json-ld-script.comp.server.tsx`, product and article detail pages | SEO |
| `seo/payload` (not installed) | `apps/cms` | Planned | `apps/cms/src/payload.config.ts` | SEO |
| `persian` (1.1.0) | `packages/schema` | Adopted | `packages/schema/src/modules/fields/semantic-fields.util.ts` | Core primitives |
| `persian` (1.1.0) | `apps/api` | Adopted | `apps/api/src/modules/payments/_rial.util.ts` | Core primitives |
| `persian` (1.1.0) | `apps/cms` | Adopted | `apps/cms/src/admin/percentage-discount-field.comp.tsx`, `apps/cms/src/modules/notifications/message-plan.util.ts` | Core primitives |
| `persian` (1.1.0) | `apps/web` | Adopted | `apps/web/src/shared/lib/format.util.ts`, `apps/web/src/modules/auth/phone-field.comp.client.tsx` | Core primitives |
| `healthcheck` (^5.0.0) | `apps/cms` | Adopted | `apps/cms/src/modules/health/manager.service.ts`, `apps/cms/src/modules/health/route.endpoint.ts` | Healthcheck suite |
| `healthcheck` (^5.0.0) | `apps/api` | Adopted | `apps/api/src/modules/health/manager.service.ts`, `apps/api/src/modules/health/probe.endpoint.ts` | Healthcheck suite |
| `healthcheck` (^5.0.0) | `apps/web` | Adopted | `apps/web/src/modules/health/_manager.service.server.ts`, `apps/web/src/modules/health/route.endpoint.server.ts` | Healthcheck suite |
| `healthcheck-next` (^3.1.0), `healthcheck-node` (^3.0.1) | `apps/cms`, `apps/web` | Adopted | same files as `healthcheck` | Healthcheck suite |
| `healthcheck-payload` (^3.0.1) | `apps/cms` | Adopted | `apps/cms/src/modules/health/manager.service.ts` | Healthcheck suite |
| `healthcheck-bun` (^3.0.1) | `apps/api` | Adopted | `apps/api/src/modules/health/manager.service.ts` | Healthcheck suite |
| `healthcheck-otel`, `healthcheck-prometheus` (not installed) | all apps | Planned (decision open) | — | Healthcheck suite |
| `jwt` (1.1.0) | `apps/api` | Adopted | `apps/api/src/shared/lib/session.util.ts` ([ADR](./decisions/2026-12-jwt.md)) | Core primitives |
| `eslint-config` (^9.39.3), `typescript-config` (^5.9.3) | all workspaces | Adopted | each `eslint.config.js` or `eslint.config.mjs`, and `tsconfig.json` | Shared tools |
| `env` | all workspaces | Not applicable (deprecated; replaced by `@t3-oss/env-core` and `@t3-oss/env-nextjs`) | `apps/api/src/shared/lib/env.constants.ts`, `apps/cms/src/shared/lib/env.constants.ts`, `apps/web/src/shared/lib/env.constants.server.ts` | — |

Where each package is allowed is defined in [SERVICE-BOUNDARIES.md](./SERVICE-BOUNDARIES.md).
