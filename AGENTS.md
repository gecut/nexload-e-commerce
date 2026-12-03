# AGENTS Guide

This file defines the execution contract for AI agents working in this repository.

## 1. Source of Truth

Use this priority order:

1. Explicit task/user requirements
2. Relevant `.agents/skills/nexload-*` skills for engineering rules
3. Relevant project documentation under `docs/`
4. Current source code and configuration for actual implementation/runtime behavior
5. `graphify-out/` for discovery and dependency/navigation assistance

Never treat Graphify, generated context, assumptions, or previous implementations as authoritative over the relevant skill, project documentation, or inspected source.

### Nexload Skills

Before meaningful implementation or review:

- Discover the installed `.agents/skills/nexload-*` skills.
- Inspect each relevant `SKILL.md` individually.
- Apply only skills whose scope matches the task.
- Do not infer a skill's rules from its name.

Current baseline routing:

| Skill                | Primary responsibility                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| `nexload-code`       | TypeScript, module design, abstractions, dependencies, trust boundaries, general code architecture |
| `nexload-package`    | Package boundaries, public APIs, exports, dependencies, build/publish artifacts                    |
| `nexload-react`      | React architecture, components, hooks, state, render purity, Server/Client boundaries              |
| `nexload-design`     | UI system, tokens, layout, responsive behavior, RTL, CSS, visual consistency                       |
| `nexload-cto-review` | Explicit architecture/code review and prioritized findings; not an implementation workflow         |

A Nexload skill is the primary engineering authority **inside its own scope**. Project-specific architecture and behavior still come from `docs/` and the inspected source.

Do not assume a Nexload skill exists for Next.js, Payload, security, performance, accessibility, CI/CD, or another domain unless it is actually present and inspected.

---

## 2. Understand the Repository First

Before changing meaningful behavior:

1. Inspect the repository structure and relevant workspace `package.json` files.
2. Inspect `docs/` and read all documentation relevant to the affected domain.
3. Read architectural documents first when boundaries or ownership are involved, especially:
   - `docs/architecture/SERVICE-BOUNDARIES.md`
   - relevant migration/cutover documents such as `REFERENCE-KIT-CUTOVER.md`

4. Load the relevant `nexload-*` skills.
5. Use Graphify for targeted discovery.
6. Inspect the affected source directly before making conclusions or changes.

Do not implement from Graphify, documentation, or generated context alone.

---

## 3. Architecture Invariants

This repository is a pnpm/Turborepo modular commerce kit.

Primary runtime flow:

```text
Browser / apps/web
        │ mutations/session
        ▼
     apps/api
        │ authenticated service RPC
        ▼
     apps/cms
        ▲
        │ public server-side reads
     apps/web
```

Shared domain flow:

```text
apps/* → packages/contracts → packages/schema
```

### Ownership

- `apps/cms`
  - Owns Payload CMS, PostgreSQL, transactions, durable state and data integrity.
  - Only this app may initialize Payload or access PostgreSQL directly.

- `apps/api`
  - Bun + oRPC BFF.
  - Owns sessions, public mutation APIs, OTP, abuse protection and external integrations.
  - Must not access the database directly.

- `apps/web`
  - Next.js storefront.
  - Owns presentation, RTL/localization, Server/Client boundaries and storefront caching.
  - Public reads may use CMS service endpoints.
  - Customer mutations go through `apps/api`.

- `packages/schema`
  - Canonical framework-independent entity definitions and schemas.

- `packages/contracts`
  - Network/service contracts and end-to-end type boundaries.

- `packages/observability`
  - Shared logging, metrics and tracing concerns.

### Hard Boundaries

- No `apps/* → apps/*` source imports.
- Cross-app communication happens through HTTP/RPC and shared contracts.
- No PostgreSQL/Payload runtime outside `apps/cms`.
- Preserve the dependency direction defined by project documentation.
- Store canonical dates/data formats internally; localization belongs at presentation boundaries.
- Preserve Persian/RTL and currency normalization rules documented by the project.

---

## 4. Graphify

The shared knowledge graph lives in `graphify-out/`.

For architecture, dependency tracing, impact analysis, and unfamiliar areas, start with a budget-limited:

```bash
graphify query ...
graphify path ...
graphify explain ...
```

Required sequence:

```text
Nexload skills + docs
        ↓
Graphify discovery
        ↓
Targeted source inspection
        ↓
Implementation
        ↓
Validation
```

Graphify is a navigation/indexing aid, not a source of runtime truth.

If it is unavailable, stale, ambiguous, or insufficient, use targeted `rg`, file inspection, and configuration inspection instead.

After meaningful changes to symbols, imports, dependencies, files, or module boundaries:

```bash
pnpm graphify:build
```

Do not rebuild Graphify for text-only changes.

---

## 5. Change Strategy

Keep changes local and respect existing ownership.

For common cross-layer work:

```text
Entity/data shape
packages/schema
    ↓
packages/contracts
    ↓
apps/cms / apps/api
    ↓
apps/web
```

For API changes:

```text
packages/contracts
    ↓
apps/api implementation
    ↓
apps/web consumer
```

Before creating a new abstraction, package, utility, component, hook, or pattern:

1. Search the repository for an existing equivalent.
2. Check the relevant Nexload skill.
3. Check `docs/` for an established convention.
4. Prefer extending the established pattern over introducing a parallel one.

Prefer:

- single-responsibility files;
- small and deterministic modules;
- explicit boundaries;
- minimal public APIs;
- one primary export per file where practical;
- `kebab-case` filenames;
- clear React Server/Client separation.

---

## 6. Branching: ts-pattern

Load the `ts-pattern` skill before writing or reviewing branching over unions, statuses, variants or `switch`/`else if` chains.

- Use `match(value).with(...).exhaustive()` for discriminated unions, enum-like string unions, order/payment/cart status values and Payload `blockType` values.
- `.exhaustive()` is the default. Use `.otherwise()` only with a comment that says why the input is open.
- Use `P.union`, `P.string` and `P.select()` instead of nested `if` statements.
- Use `isMatching(pattern)` at a trust boundary only after a Zod parse. ts-pattern does not replace Zod.
- Do not use `match` for a single boolean `if`.

See `docs/architecture/CODING-STANDARDS.md`.

---

## 7. Validation

Validate only what is relevant to the changed scope.

Repository-level checks include:

```bash
pnpm check-types
pnpm lint
pnpm check-workspace-boundaries
pnpm check-cycles
pnpm check-payload-schema-coverage
pnpm build:ci
```

At minimum, architectural changes must verify type correctness and workspace boundaries.

Do not claim runtime behavior, compatibility, or successful validation unless the relevant source or command was actually inspected/run.

---

## 8. Caveman

Caveman is optional.

- Load the full Caveman skill only for `/caveman` or an explicit Caveman level request.
- Do not make normal workflows dependent on Caveman.
- If unavailable, continue using Nexload skills, project docs, Graphify, and direct source inspection.

---

## 9. Agent Output

Keep normal output concise and decision-oriented.

Remove redundant narration, but preserve exactly when relevant:

- code;
- commands;
- paths;
- identifiers;
- API names;
- architecture boundaries;
- errors;
- validation failures;
- security or data-integrity details.

Prefer evidence from inspected repository sources over assumptions.
