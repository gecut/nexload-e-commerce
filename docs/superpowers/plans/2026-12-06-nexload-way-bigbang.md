# nexload-way Big-Bang Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move all six workspaces of `nexload-e-commerce` onto the `nexload-way` doctrine (file roles, folder roots, module entrypoints, file size, thin framework mounts, no default exports) in one coordinated pass, with zero behavior change.

**Architecture:** The work runs in waves. Every wave fans out into parallel **lanes**. Each lane owns a disjoint set of directories and commits in its own **detached** git worktree (no branch). A sequential **integrate** task then merges the lane commits into `main` in a fixed order, applies edits to shared files and runs the full gate. A phase review follows every integrate task. A user-approved mapping table (`current path → new path → role → symbol`) is the single source for every rename.

**Tech Stack:** pnpm 10 + Turborepo; Bun test runner; `apps/api` Bun + oRPC; `apps/cms` Payload 3.94 + Next 16 + PostgreSQL; `apps/web` Next 16 (Cache Components) + HeroUI 3; `packages/{schema,contracts,observability}`; `ts-pattern`, Zod 4, `@nexload-sdk/*`.

**Branch policy (user decision, 2026-12-06):** All work happens on `main`. Do not create any branch, local or remote, at any point; that includes lanes, fixes and reviews. Parallel lanes use detached worktrees (`git worktree add --detach`). Their commits reach `main` only through the integrate tasks.

**Spec:** No separate design doc. The user skipped design approval and asked for the plan directly. The doctrine itself is the spec:
- `.claude/skills/nexload-way/` (`SKILL.md` and `references/*.md`, with `references/roles.md` as the closed role table)
- `/Users/mm25zamanian/Codes/nexload-sdk/apps/docs/src/content/docs/standards/nexload-way-migration.mdx`

The Decisions section below records every policy choice. Rulings that the user has not confirmed are provisional.

---

## Conductor brief (read first)

You direct this plan; you do not write product code. You know this repository well. This section carries only what the plan relies on.

**Repository facts (verified 2026-12-06 at `aa43f1d`, before `remediation/final-review` was fast-forwarded into `main`):**

- Source counts. These files are `git ls-files '<ws>/src/**/*.{ts,tsx}'` without `/generated/` and `/migrations/`; violations come from `doctrine.mjs names`.

  | Workspace | Files | Files violating | Rules hit |
  |---|---|---|---|
  | `apps/api` | 33 | 32 | ST-01 22, ST-06 30 |
  | `apps/cms` | 216 | 155 | ST-01 50, ST-06 141, ST-07 7, ST-11 1 |
  | `apps/web` | 460 | 388 | ST-06 386, ST-07 2, ST-11 24 |
  | `packages/schema` | 58 | 57 | ST-01 57, ST-06 13, ST-07 1 |
  | `packages/contracts` | 16 | 15 | ST-01 15, ST-06 9 |
  | `packages/observability` | 5 | 4 | ST-01 4 |

- **Test baseline (fresh verify at `aa43f1d`):** api 96, cms 493, web 486, schema 113, contracts 36, observability 9 pass, 0 fail.
- **Doctrine tooling:** `node .claude/skills/nexload-way/scripts/doctrine.mjs names <files…>` and `suggest <path> --kind <role>` work today. The published `@nexload-sdk/eslint-config@9.39.3` has **no** `doctrine` option and no `nexload-doctrine` bin. Only the SDK source (`/Users/mm25zamanian/Codes/nexload-sdk/tools/eslint-config`) has them; see decision D1.
- **Shell gotcha:** zsh does not word-split unquoted variables. Pass file lists with `tr '\n' '\0' | xargs -0`.
- **Path alias:** `@/*` → `./src/*` in all three apps. cms and web also have `#/*` → `./public/*`.
- **Web modules** today: `auth blog cart checkout content custom-order inquiries landing orders profile reviews shop`. Each has `index.ts`; some also have `server.ts` and `client.ts`. ESLint in `apps/web/eslint.config.js` already blocks deep imports into another module.
- **cms modules** have no `index.ts`. `payload.config.ts` and other modules import module files directly.
- **Package public subpaths:** `packages/*/package.json` `exports`. Schema uses wildcard targets such as `"./auth/*": "./src/auth/*.entity.ts"`. **Specifiers stay unchanged; only targets move.**
- **Payload admin import map:** `apps/cms/src/app/(payload)/admin/importMap.js` is generated. It references `@/components/payload/...`. Regenerate it with `pnpm --filter cms generate:importmap`; never edit it by hand.
- **Fixed paths in root scripts:**
  - `scripts/check-nexload-adoption.mjs` lines 64–79 list exact file paths.
  - `scripts/check-payload-schema-coverage.mjs` reads `apps/cms/src/modules`.
  - `apps/cms/package.json` scripts `seed` and `seed:prod`, and its lint ignore `src/scripts`.
  - `apps/api/Dockerfile:36` builds `apps/api/src/index.ts`; that path stays.
- **Docs that cite source paths:** `AGENTS.md`, `docs/architecture/*.md` (CODING-STANDARDS, SERVICE-BOUNDARIES, NEXLOAD-SDK-ADOPTION, PROJECT-KNOWLEDGE-BASE, CURRENCY-AND-PRICING, IMAGE-GUIDELINES, `decisions/2026-12-*.md`), `docs/design/DESIGN-SYSTEM.md`, `docs/operations/HEALTH-AND-INVALIDATION.md`. Do not rewrite historical `docs/superpowers/**` files.
- **Bun `mock.module` is process-wide**, and a mock is keyed by its path string. After a rename, a stale path mocks nothing. The test may then still pass against the real module. See Review Focus 4.
- **Next.js Cache Components:** route segment config (`dynamic`, `revalidate`, `runtime`, `experimental_ppr`) must stay a literal in the `app/` file. Next reads it statically, so it cannot be re-exported.

**Safety rules (binding on you and every subagent; copy them into each dispatch):**

1. Tests may use only the database `nexload_commerce_test`. Never write, migrate or seed against the database named in `apps/cms/.env`. Never edit any `.env` file.
2. Work only on `main`. **Never create a branch** (no `git branch`, `git switch -c`, `git checkout -b`, or `isolation: "worktree"`, which creates one). Never push, and never open a PR without the user's own word. Never run destructive git:
   - `reset --hard`, `clean -fd`, `checkout .`
   - `stash`
   - history rewrite or force operations
   - `git add -f`

   Nobody switches branches; the main checkout stays on `main`. Lanes run in detached worktrees that you create.
3. Never commit `.superpowers/`, `.enola/`, `.worktrees/`, `output/` or `graphify-out/` changes. Do not delete `graphify-out/` or the `graphify:*` scripts.
4. Never log or print codes, keys, tokens, JWTs, cookies, session ids, phone numbers, card or Sheba numbers, or request bodies.
5. No real SMS, no real payment. Do not stop processes you did not start; no broad `pkill`.
6. **Zero behavior change:**
   - No HTTP/RPC route, procedure name or payload shape changes.
   - No Payload collection slug, field name, hook behavior or access rule changes.
   - No log event name changes (`domain.entity.action` strings stay byte-identical).
   - No cache tag changes.
   - Exported symbol renames are allowed; their string identities above are not.
7. Never edit generated output: `apps/cms/src/generated/`, `payload-types.ts`, `importMap.js` except via its generator, `.next/`, `dist/`, or migrations you did not create. **No new Payload migration may be needed.** If `payload generate:types` shows a diff, stop the lane.
8. Never suppress a doctrine finding (`eslint-disable`, allowlist growth, baseline edits). A justified exception is a decision for the user (see the Decisions section).
9. Phases 18–27 of `2026-12-04-remediation-backlog.md` stay unapproved. Do not start them, and do not let them run in parallel with this plan (decision D6).

**Models (only these two are allowed):**

| Tag | Model | Use for |
|---|---|---|
| `[S]` | Sonnet 5.5, effort **high** | Mechanical renames and moves from the approved map, integrate tasks, scripts, docs, fix rounds |
| `[O]` | Opus 5.5, effort **medium** | Mapping with role judgment, file splits, the router and contract splits, mount thinning, phase reviews, final review |

Fix-loop escalation for rounds 4–5 goes from `[S]` to `[O]`. Nothing escalates above `[O]`.

**Lane protocol (every parallel wave):**

1. On `main`, record `WAVE_BASE=$(git rev-parse HEAD)` in the ledger.
2. For each lane, create a detached worktree: `git worktree add --detach .worktrees/<task-id> "$WAVE_BASE"`. Dispatch the lane without `isolation`, telling it to `cd` into that absolute path and work only there. In the worktree the lane runs `pnpm install --frozen-lockfile --offline` once and commits on the detached HEAD. It reports its final commit SHA (`git rev-parse HEAD`) as `LANE_HEAD`; record it in the ledger at once, because a detached commit has no branch to find it by.
3. A lane edits only paths under its **Owns** list. It never edits **shared files**:
   - root `package.json`
   - `scripts/**`
   - `docs/**`
   - `AGENTS.md`
   - any other lane's directories

   A lane that needs a shared-file change writes it under `## Shared-file edits` in its report as exact before/after lines.
4. Lane verification uses `gate.sh --no-db --ws <its workspaces>`. cms integration tests skip without `TEST_DATABASE_URL`. Only integrate tasks run with the DB, so parallel lanes never share the test DB.
5. The integrate task runs in the main checkout on `main`. It merges each lane in the listed order with `git merge --no-ff <LANE_HEAD> -m "merge(<scope>): lane <task-id>"`, applies all `Shared-file edits` and runs the full gate. A merge conflict outside shared files is a plan defect: you rule on it and record the ruling.
6. After the integrate gate passes, remove each lane worktree with `git worktree remove .worktrees/<task-id>`, then run `git worktree prune`. Never remove a worktree whose `LANE_HEAD` is not yet merged into `main` (`git merge-base --is-ancestor <LANE_HEAD> main` must succeed).

**Gate script.** Save it at `<your SDD workspace>/gate.sh`. It is not committed.

```bash
#!/usr/bin/env bash
# usage: gate.sh [--no-db] [--build] [--ws "apps/api apps/cms ..."]
MAIN=/Users/mm25zamanian/Codes/nexload-e-commerce
URL=$(grep '^DATABASE_URL=' "$MAIN/apps/cms/.env" | cut -d= -f2-)
TEST_URL="${URL%/*}/nexload_commerce_test"
export DATABASE_URL="$TEST_URL"
NO_DB=; BUILD=; WS="apps/api apps/cms apps/web packages/schema packages/contracts packages/observability"
while [ $# -gt 0 ]; do case $1 in --no-db) NO_DB=1;; --build) BUILD=1;; --ws) WS=$2; shift;; esac; shift; done
if [ -n "$NO_DB" ]; then unset TEST_DATABASE_URL; else export TEST_DATABASE_URL="$TEST_URL"; fi
LOG=$(mktemp -d); fails=0
run() { local name=$1; shift
  if (eval "$@") >"$LOG/$name.log" 2>&1; then printf 'PASS %-26s %s\n' "$name" "$(grep -E '^ *[0-9]+ (pass|fail|skip)' "$LOG/$name.log" | tr '\n' ' ')"
  else fails=$((fails+1)); printf 'FAIL %-26s\n' "$name"; grep -E 'error|Error|FAIL|fail' "$LOG/$name.log" | head -8 | sed 's/^/     /'; fi; }
run check-types      'pnpm check-types'
run lint             'pnpm lint'
run boundaries       'pnpm check-workspace-boundaries'
run cycles           'pnpm check-cycles'
run schema-coverage  'pnpm check-payload-schema-coverage'
run doctrine-names   'pnpm check-doctrine-names'
[ -z "$NO_DB" ] && run nexload-adoption 'pnpm check-nexload-adoption'
for ws in $WS; do run "test:${ws//\//-}" "cd $ws && bun test"; done
[ -n "$BUILD" ] && run build 'pnpm build:ci'
echo "FAILURES=$fails logs=$LOG head=$(git rev-parse --short HEAD) branch=$(git branch --show-current)"
exit $fails
```

In lanes, `check-nexload-adoption` is skipped because its fixed paths are updated only at integrate. Every integrate gate must print each workspace's pass count **equal** to the Phase 1 baseline, with 0 fail.

---

## Decisions

The user rules on D1–D6 before Phase 1 starts. D7 is settled at the Phase 2 approval gate. "Proposed" marks the conductor's recommendation.

| ID | Question | Proposed | If the user says otherwise |
|---|---|---|---|
| D1 | Doctrine ESLint (`nexloadConfig({ doctrine: true })`, `nexload-doctrine verify`) needs a newer `@nexload-sdk/eslint-config` published from the SDK source. | The user publishes it from `nexload-sdk` before Phase 7. Task 7.1 then enables it. | Task 7.1 is skipped and logged. `check-doctrine-names` plus the `wc -l` size check remain the only enforcement. Import-boundary, local-unit-size and PM-01 lint stay unenforced. |
| D2 | Module entrypoints `server.ts` and `client.ts` fail ST-06 (only `index.ts` is exempt). Next needs separate server-only and client-safe doors. | Keep `index.ts` + `server.ts` + `client.ts` as the three doors for `modules/<m>/` and `shared/{ui,lib}/`. `check-doctrine-names` allows exactly these two basenames at a door folder's root. The user files an SDK exemption request. | Single `index.ts` per module. Every server-only export then moves behind a dynamic boundary. This is a larger redesign; stop and re-plan web. |
| D3 | Base branch. | **Decided by the user:** `main`. `remediation/final-review` and the skill migration are already on `main`. No new branch is created. | — |
| D4 | Web module names. The rule is a plural entity or a concept name. | `blog`→`articles`, `cart`→`carts`, `custom-order`→`custom-orders`, `profile`→`account`, `shop`→`catalog`, `shared/layout`→`modules/site-chrome` (code already calls it `getSiteChrome`). Unchanged: `auth checkout content inquiries landing orders reviews`. | Use the user's names in the map. |
| D5 | cms `src/seed/` and `src/scripts/` must leave `src/`. | Move them to `apps/cms/scripts/` and `apps/cms/scripts/seed/`. Update the `seed` and `seed:prod` scripts and the lint ignore. They keep the `@/` alias; check `tsconfig` `include` covers them. | Use the user's target. |
| D6 | Feature freeze. | No other work touches `apps/**` or `packages/**` on `main` until Phase 7 ends. | Each parallel change conflicts with lane merges; the conductor stops before Phase 3. |
| D7 | Rows whose role is not in the closed role table. Known examples: `env`, logging setup, test fixtures, `operations.ts` root, `rpc.ts`, `*.d.ts` under `types/`. | Each map lists them under `## Unclear role` with a proposal. The user rules at the Phase 2 gate. | — |

---

## Global Constraints

- File name pattern: `[_]<what>.<role>[.server|.client][.test|.integration.test|.e2e.test].<ext>`. Roles come **only** from `.claude/skills/nexload-way/references/roles.md`. `<what>` never repeats the folder name.
- Allowed `src/` roots: `app`, `routes`, `modules`, `shared`, `generated`, `migrations`, `admin`, `client`. Under `shared/` only `ui` and `lib`.
- Exempt basenames: `index.ts`, `index.tsx`, `payload.config.ts`, `instrumentation.ts`, `instrumentation-client.ts`, `middleware.ts`, `proxy.ts`, `mdx-components.tsx`, `router.tsx`, `payload-types.ts`. With D2 approved, also `server.ts` and `client.ts` at a door folder root.
- Exempt files: `*.d.ts`, `*.gen.ts`, `*.config.{ts,mts,js,mjs}`. Exempt dirs: `app`, `routes`, `generated`, `migrations`.
- `export default` only in `**/src/app/**`, `**/src/routes/**`, config files, `payload.config.ts`, `middleware.ts`, `proxy.ts`, `instrumentation.ts`. A mount re-exports: `export { CartPage as default } from "@/modules/carts";`.
- Exported symbols are unique per app and readable without their path (NM-05): `modules/carts/drawer.comp.tsx` exports `CartDrawer`. No `as` renames on import, except to resolve a clash between two external packages.
- A non-test source file is at most **250 lines**; split by moving the largest local unit first (CD-08). A local unit is at most 15 lines.
- Tests sit beside the file and repeat its full name: `drawer.comp.tsx` gets `drawer.comp.test.tsx`.
- Union and status branching uses `match().exhaustive()`; no `switch`. Today there are 0 `switch` statements outside generated code; keep it at 0.
- Package public subpath specifiers (`@repo/schema/auth/*`, `@repo/contracts/cms`, etc.) do not change; only `exports` targets change.
- Use `git mv` for every move, so history follows the file.
- Commits follow Conventional Commits, scope = workspace short name (`api`, `cms`, `web`, `schema`, `contracts`, `observability`, `repo`), end with the trailer of the model that wrote it (`Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` or `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`).
- Logging follows the `logger` skill: no `console.*`; event names unchanged.

## Review Focus

1. **Package `exports` target drift:** a moved file leaves a wildcard subpath (`./auth/*`) resolving to nothing. A consumer import that no workspace currently uses breaks only later. Expect: every `exports` target resolves to at least one file. Owner: Tasks 3.1–3.3 (`package-exports.test.ts`).
2. **Payload config drift:** splitting `*.hooks.ts` into role files, or registering collections from a module `index.ts`, can drop a hook, reorder collections or change an access function. Expect: the per-collection fingerprint (slug, field names, hook counts per type, access keys, endpoint paths, job slugs) is byte-identical to the Phase 1 baseline, and `pnpm --filter cms generate:types` yields no diff. Owner: Tasks 4.2, 4.3, 5.x cms lanes, 6.2a, 6.2b.
3. **Next route table drift:** a mount re-export drops `metadata`, `generateMetadata`, `generateStaticParams` or a segment config, so the route renders but loses SEO metadata or changes static/dynamic mode. Expect: the `next build` route list and its ○/◐/ƒ markers are identical to the baseline, and `<meta name="robots">` and `<title>` on `/cart`, `/checkout` and `/shop/<slug>` are unchanged. Owner: Task 6.1.
4. **Stale `mock.module` paths:** a renamed module whose test still mocks the old path string mocks nothing. Expect: every `mock.module("<path>")` argument in the repo resolves to an existing file. Owner: every integrate task (step "mock paths resolve").
5. **Server-only leaking through a barrel:** a client component imports `@/shared/lib` (`index.ts`), which re-exports a `*.server.ts` file. Expect: `index.ts` and `client.ts` re-export no `.server` file, and `pnpm --filter web build` passes. Owner: Task 4.4 (door test) and every web integrate.

---

## Phase 0 — Preconditions (conductor + user, no subagent)

- [ ] **Step 1:** Get the user's rulings on D1, D2, D4, D5 and D6 (D3 is decided). Record each as `Ruling:` in the ledger.
- [ ] **Step 2:** Confirm the base. `git branch --show-current` prints `main`. `git branch --list` lists only `main`, or only branches the user chose to keep. `.claude/skills/nexload-way/scripts/doctrine.mjs` is tracked (`git ls-files .claude/skills/nexload-way/scripts/doctrine.mjs` prints the path).
- [ ] **Step 3:** Create the local tag `git tag nexload-way-start` on `main`. It is a tag, not a branch. Never push the tag.
- [ ] **Step 4:** Write `gate.sh` (Conductor brief).
  1. Run `bash gate.sh --build` and record the pass counts as the **baseline**. Expected: `FAILURES=0` and the counts in the brief. If they differ, record the real numbers; those become the baseline.
  2. Run `bash gate.sh --no-db` and record those counts as the **lane baseline**. cms integration tests skip there.

  "Count unchanged" in a lane means equal to the lane baseline plus the tests that earlier merged tasks added. In an integrate task it means equal to the baseline plus those same tests.
- [ ] **Step 5:** Record three baselines in the SDD workspace:
  1. **Route table:** `pnpm --filter web build 2>&1 | sed -n '/Route (app)/,$p' > routes.baseline.txt`.
  2. **Payload fingerprint:** write `<SDD>/payload-fingerprint.ts`. It imports the cms config and prints, per collection and global: `slug`, sorted field names, the count of each hook type, sorted access keys and endpoint paths; then job task slugs. Run it with `cd apps/cms && DATABASE_URL=<test url> bun --env-file=/Users/mm25zamanian/Codes/nexload-e-commerce/apps/cms/.env <SDD>/payload-fingerprint.ts > <SDD>/payload.baseline.txt`. The explicit `DATABASE_URL` overrides the env file. Use the same absolute `--env-file` path inside worktrees, which have no `.env`. The script must not connect to a database; it only awaits the built config.
  3. **enola:** `generate_snapshot` on `apps/` and `packages/`, then `set_baseline`.

---

## Phase 1 — Foundation (sequential, 1 task)

### Task 1.1 `[S]`: Doctrine name check script

**Files:**
- Create: `scripts/check-doctrine-names.mjs`
- Create: `scripts/check-doctrine-names.test.mjs`
- Modify: `package.json` (root `scripts`)
- Modify: `AGENTS.md` §7 (add `pnpm check-doctrine-names` to the command list)

**Interfaces:**
- Produces: `pnpm check-doctrine-names`. It checks the workspaces in the exported array `enforcedWorkspaces` and exits 1 on any violation. `node scripts/check-doctrine-names.mjs --report` prints a per-workspace count for all six workspaces and exits 0. Integrate tasks append a workspace to `enforcedWorkspaces` once it is clean.
- Produces: `export function listSourceFiles(workspace: string): string[]` (git-tracked `src/**/*.{ts,tsx}` without `/generated/` and `/migrations/`). Also produces `export function isDoorFile(path: string): boolean`: true only for `server.ts` or `client.ts` directly under `src/modules/<m>/`, `src/shared/ui/` or `src/shared/lib/`, and only when D2 is approved; otherwise always false.

- [ ] **Step 1: Write the failing tests** in `scripts/check-doctrine-names.test.mjs` with `node:test`:
  - `isDoorFile("apps/web/src/modules/catalog/server.ts") === true`
  - `isDoorFile("apps/web/src/shared/lib/client.ts") === true`
  - `isDoorFile("apps/web/src/modules/catalog/_x/server.ts") === false`
  - `isDoorFile("apps/web/src/modules/catalog/server.util.ts") === false`
  - `listSourceFiles("packages/observability")` contains `packages/observability/src/index.ts` and no path containing `/generated/`.
- [ ] **Step 2:** Run `node --test scripts/check-doctrine-names.test.mjs`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement.** Spawn `node .claude/skills/nexload-way/scripts/doctrine.mjs names` with the file list as an argv array (never a joined string). Drop output lines whose path passes `isDoorFile`. Print `<workspace> files=<n> bad_files=<m>`. Start with `export const enforcedWorkspaces = [];`. Add root script `"check-doctrine-names": "node scripts/check-doctrine-names.mjs"`.
- [ ] **Step 4:** Run `node --test scripts/check-doctrine-names.test.mjs`, then `pnpm check-doctrine-names` and `node scripts/check-doctrine-names.mjs --report`. Expected: tests PASS, exit 0, and report counts equal the brief's table (door files subtracted when D2 is approved).
- [ ] **Step 5: Commit** `chore(repo): add the doctrine file-name check`.

**Phase 1 gate:** `bash gate.sh` → `FAILURES=0`.

---

## Phase 2 — Mapping (parallel, read-only; then a user approval gate)

The lanes write only their own map file in the main checkout; they need no worktree. They do not commit; the conductor commits all maps together.

**Map file format.** Every map is `docs/superpowers/plans/nexload-way-map/<name>.md` with these sections, in order:

1. `## Moves`: a table with columns `current path | new path | role | exported symbols old → new | notes`. There is one row per file, tests included. Unchanged files are listed with `—` in the new-path column. Every new path must pass `doctrine.mjs names`; use `doctrine.mjs suggest` for each row.
2. `## Module and folder renames`: `old dir → new dir`, applying D4 and D5.
3. `## Unclear role` (D7): `path | why no role fits | proposed role and path`.
4. `## Splits`: each non-test file over 250 lines, with its line count and the proposed units (`unit name → new file → symbol`) chosen by CD-08 (largest local unit first).
5. `## Default exports`: each `export default` outside the allowed globs, with its replacement.
6. `## Mounts` (web and cms `app/` only): each `app/**` file over 8 lines that holds logic, with the module file that will own the logic and the exact re-export line.
7. `## Shared-file edits`: the before/after lines needed in `scripts/**`, root `package.json`, `docs/**` and `AGENTS.md`.
8. `## Import fan-out`: every file outside the lane's workspace that imports a moved file (`rg` the old specifier). Expected: empty for apps, because imports never cross apps.

### Task 2.1 `[S]`: Map packages

**Owns (write):** `docs/superpowers/plans/nexload-way-map/packages.md`. Reads `packages/{schema,contracts,observability}`.

- [ ] **Step 1:** Map `packages/schema`. Move `src/<domain>/` to `src/modules/<domain>/`; keep `*.entity.ts` names. Non-entity files get a role (`product-pricing.ts`, `discount-evaluation.ts`, `address-bounds.ts`, `sms-template.ts`, `notification-delivery-retry.ts`, `fields/semantic-fields.ts` with 391 lines). List the new `exports` targets with the same specifiers.
- [ ] **Step 2:** Map `packages/contracts`. Subpaths `.`, `./cms`, `./api`, `./api/client`, `./cache-tags`, `./refund-destination`, `./address-bounds` keep their specifiers. Under `## Splits`, propose how `src/cms/index.ts` (1229 lines) and `src/api/index.ts` (468 lines) break into `<what>.contract.ts` files per domain under `src/modules/<domain>/`, composed by the subpath entry files.
- [ ] **Step 3:** Map `packages/observability`. `error.ts`, `trace.ts` and `testing.ts` get roles under `src/modules/` or `src/shared/lib/`. `src/index.ts` (323 lines) becomes re-exports only. The `./testing` subpath keeps its specifier.
- [ ] **Step 4:** Validate every new path with `doctrine.mjs names`. Expected: exit 0 for the whole new-path column.

### Task 2.2 `[O]`: Map `apps/api`

**Owns:** `docs/superpowers/plans/nexload-way-map/api.md`.

- [ ] **Step 1:** Map all 33 files.
  - `src/lib/` → `src/shared/lib/` or into modules.
  - `src/middleware/` → `modules/rate-limit/` or `shared/lib/`. Decide which by consumers.
  - `src/index.ts` stays.
- [ ] **Step 2:** Under `## Splits`, split `src/rpc.ts` (674 lines) into one `<what>.router.ts` per domain module (for example `modules/auth/session.router.ts`, `modules/carts/cart.router.ts`). Add a composition mount `src/routes/rpc.ts` that imports each router from its module `index.ts` and builds the root router. Procedure names and the root router shape must stay identical; list every procedure path old → new file.
- [ ] **Step 3:** Validate the new paths with `doctrine.mjs names`. Expected: exit 0.

### Task 2.3 `[O]`: Map `apps/cms`

**Owns:** `docs/superpowers/plans/nexload-way-map/cms.md`.

- [ ] **Step 1:** Map the root folders:
  - `src/lib/` → `src/shared/lib/`
  - `src/health/` → `src/modules/health/`
  - `src/jobs/*.task.ts` → their domain modules as `<what>.job.ts`. Proposed: `notification-projector` → `modules/notifications/projector.job.ts`, `order-expiry` → `modules/orders/expiry.job.ts`, `sms-delivery` → `modules/sms/delivery.job.ts`. Map `commerce-queue-backlog.ts` by its consumer and `jobs/index.ts` to a registration in each module's `index.ts`.
  - `src/components/payload/**` → `src/admin/**` as `.comp.tsx`.
  - `src/seed/` and `src/scripts/` → `apps/cms/scripts/` per D5.
  - `src/test/` → D7 row.
  - `src/types/*.d.ts` → D7 row.
  - Root files `operations.ts` and `payload-config.test.ts` → D7 or a module.
- [ ] **Step 2:** Map the loose files in `src/modules/`: `access.ts`, `admin-localization.ts`, `customer-assertion.ts`, `operations.access.ts`, `customer-access.integration.test.ts`, `admin-preview.test.ts`.
- [ ] **Step 3:** Map every module file. `*.hooks.ts` becomes role files (`_<what>.before-change.ts`, `_<what>.after-change.ts`, …), one per hook function. Add `index.ts` per module, exporting only what `payload.config.ts`, `operations` or another module uses. List each cross-module deep import that must switch to the module `index.ts`.
- [ ] **Step 4:** Under `## Splits`, cover every cms file over 250 lines: `payment.operations.ts` 768, `checkout.operations.ts` 682, `catalog.operations.ts` 508, `cart.operations.ts` 505, `sms-delivery.task.ts` 476, `auth.operations.ts` 441, `notification-projector.task.ts` 434, `admin-localization.ts` 394, `order.operations.ts` 383, `order-transitions.ts` 361, `refunds.ts` 313, `content.operations.ts` 282, `customer.operations.ts` 252. Files moving out of `src/` per D5 are not split. `test/commerce-fixtures.ts` (426) follows its D7 ruling.
- [ ] **Step 5:** Under `## Shared-file edits`, list the `check-nexload-adoption.mjs` rows for `apps/cms/src/lib/rich-text-editor.ts`, `apps/cms/src/lib/env.ts` and `apps/cms/src/modules/integration/revalidator.ts`, and the `apps/cms/package.json` script lines. Also list the admin component path strings in the Payload config. They are inside cms and owned by the lane, but list them so the importMap regeneration can be checked.
- [ ] **Step 6:** Validate the new paths with `doctrine.mjs names`. Expected: exit 0.

### Task 2.4 `[S]`: Map web modules A

**Owns:** `docs/superpowers/plans/nexload-way-map/web-a.md`. Scope: `apps/web/src/modules/{auth,blog,cart,checkout,content,custom-order}` with D4 names.

- [ ] **Step 1:** Map every file. Client leaves get `.client` after the role when they hold `"use client"` (ST-08). Server-only files get `.server`.
- [ ] **Step 2:** Under `## Splits`, cover `checkout/checkout-panel.tsx` 535, `cart/cart-provider.tsx` 290, `custom-order/custom-order-demo.tsx` 271 and `cart/cart-drawer.tsx` 270.
- [ ] **Step 3:** Validate the new paths with `doctrine.mjs names`. Expected: exit 0.

### Task 2.5 `[S]`: Map web modules B

**Owns:** `docs/superpowers/plans/nexload-way-map/web-b.md`. Scope: `apps/web/src/modules/{inquiries,landing,orders,profile,reviews,shop}`.

- [ ] **Step 1:** Map every file as in Task 2.4.
- [ ] **Step 2:** Under `## Splits`, cover `landing/_hat-scroll-sequence-runtime.ts` 619, `orders/order-detail-page.tsx` 274, `profile/_address-form-dialog.tsx` 260 and `shop/product-gallery.tsx` 259.
- [ ] **Step 3:** Validate the new paths with `doctrine.mjs names`. Expected: exit 0.

### Task 2.6 `[O]`: Map web shared, mounts and root

**Owns:** `docs/superpowers/plans/nexload-way-map/web-shared.md`. Scope: `apps/web/src/shared/**`, `apps/web/src/app/**`, `apps/web/src/{instrumentation,proxy}.ts`.

- [ ] **Step 1:** Map the shared folders.
  - `shared/config/` → `shared/lib/*.constants.ts`.
  - `shared/layout/` → `modules/site-chrome/` (D4).
  - `shared/testing/radio-inputs.ts` → `shared/lib/radio-inputs.util.ts` (or D7).
  - `shared/ui/{drawer,overlay}/` subfolders: flatten, or keep them as slice folders when they hold several private files (ST-14).
  - Map every `shared/ui` and `shared/lib` file.
- [ ] **Step 2:** Define the doors (D2): `shared/ui/index.ts`, `shared/lib/index.ts`, `shared/lib/server.ts` and `shared/lib/client.ts` if a client-only file exists. List every importer specifier change `@/shared/<dir>/<file>` → `@/shared/<dir>` or `@/shared/<dir>/server`; there are 63 distinct specifiers today.
- [ ] **Step 3:** Under `## Mounts`, list every `app/**` file over 8 lines with logic, using the line counts from the brief (`payment/result/page.tsx` 86, `layout.tsx` 61, `sitemap.ts` 57, …). For each, give the owning module file (`<what>.page.tsx`, `<what>.layout.tsx`, or a `.service.server.ts` for `sitemap`/`robots`/`manifest`) and the exact mount lines. Segment config literals stay in the mount.
- [ ] **Step 4:** Under `## Default exports`, cover `shared/lib/healthcheck.server.ts` and `shared/ui/toman-icon.tsx`. Under `## Splits`, cover `shared/layout/_mobile-navigation-drawer.tsx` 276 and `shared/ui/form-controls.tsx` 257.
- [ ] **Step 5:** Validate the new paths with `doctrine.mjs names`. Expected: exit 0.

### Task 2.7 (conductor): Consolidate and get approval

- [ ] **Step 1:** Check symbol uniqueness per app across the `exported symbols` columns. Expected: no duplicate symbol within `apps/web`, within `apps/cms` or within `apps/api`.
- [ ] **Step 2:** Check that every file listed by `git ls-files` for the six workspaces appears exactly once in the `## Moves` tables. Expected: count equality per workspace.
- [ ] **Step 3:** Commit the maps: `docs(repo): add the nexload-way mapping tables`.
- [ ] **Step 4: USER APPROVAL GATE.** Send the user a summary: renames per workspace, module renames, every `## Unclear role` row (D7) and every split. Wait for approval. Record their rulings as `Ruling:` lines and apply corrections to the maps in a follow-up commit. **No file moves before this approval** (required by the SDK migration doc).

---

## Phase 3 — Packages (3 parallel lanes, then integrate)

### Task 3.1 `[S]`: Lane schema

**Owns:** `packages/schema/**`.
**Interfaces:** Produces unchanged specifiers `@repo/schema`, `@repo/schema/<domain>/*`, `@repo/schema/catalog/product-pricing`, `@repo/schema/checkout/discount-evaluation`, `@repo/schema/customers/address-bounds`, `@repo/schema/notifications/notification-delivery-retry`, `@repo/schema/notifications/sms-template`, `@repo/schema/semantic-fields`.

- [ ] **Step 1: Write the failing test** `packages/schema/src/package-exports.test.ts`.
  - For each `exports` entry, resolve its target relative to the package root.
  - A non-wildcard target must exist (`await Bun.file(p).exists()`).
  - A wildcard target must match at least one file: `new Bun.Glob(target.replace(/^\.\//, "")).scan({ cwd: packageRoot })` yields at least one path.
  - Test name: `"every exports target resolves to a file"`.
- [ ] **Step 2:** Run `cd packages/schema && bun test src/package-exports.test.ts`. Expected: PASS on the old layout, which proves the test reads the current map. Then point one target in a scratch copy at a missing file and confirm the test FAILS. Revert the scratch change.
- [ ] **Step 3:** Apply `packages.md` schema rows with `git mv`. Update `exports` targets and internal relative imports. Move the test into the new layout as its map row says.
- [ ] **Step 4:** Split `semantic-fields.ts` per the map. Each new file is at most 250 lines.
- [ ] **Step 5:** Run `bash gate.sh --no-db --ws packages/schema` from the worktree, then `pnpm check-types` (whole repo, which covers consumers). Expected: schema tests = baseline + 1 (the new exports test), 0 fail; `check-types` PASS.
- [ ] **Step 6: Commit** `refactor(schema): move entities into modules on the nexload-way layout`.

### Task 3.2 `[O]`: Lane contracts

**Owns:** `packages/contracts/**`.
**Interfaces:** Produces unchanged specifiers `@repo/contracts`, `/cms`, `/api`, `/api/client`, `/cache-tags`, `/refund-destination`, `/address-bounds`. The exported symbol names of the `cms` and `api` entries stay identical, because consumers import them.

- [ ] **Step 1:** Add `packages/contracts/src/package-exports.test.ts`, the same test as Task 3.1 Step 1 adapted to conditional exports (check each `types` and `import` target). Run it; expected: PASS.
- [ ] **Step 2:** Add `packages/contracts/src/public-surface.test.ts`. It imports each subpath entry and asserts `Object.keys(mod).sort()` equals a literal array captured from the current code. Capture the arrays by running the import once before any move, and paste the literals into the test. Run it; expected: PASS.
- [ ] **Step 3:** Apply the `packages.md` contracts rows and the `src/cms/index.ts` and `src/api/index.ts` splits. Each `<what>.contract.ts` is at most 250 lines.
- [ ] **Step 4:** Run `bash gate.sh --no-db --ws packages/contracts` and `pnpm check-types`. Expected: contracts tests = baseline + 2, 0 fail; `public-surface.test.ts` unchanged and passing.
- [ ] **Step 5: Commit** `refactor(contracts): split contracts by domain on the nexload-way layout`.

### Task 3.3 `[S]`: Lane observability

**Owns:** `packages/observability/**`.

- [ ] **Step 1:** Add `package-exports.test.ts` (as in Task 3.2) and `public-surface.test.ts` for `.` and `./testing`, with literal key arrays captured before the move. Run them; expected: PASS.
- [ ] **Step 2:** Apply the `packages.md` observability rows. `src/index.ts` becomes re-exports only, at most 250 lines.
- [ ] **Step 3:** Run `bash gate.sh --no-db --ws packages/observability` and `pnpm check-types`. Expected: baseline + 2, 0 fail.
- [ ] **Step 4: Commit** `refactor(observability): move logger wiring into modules on the nexload-way layout`.

### Task 3.4 `[S]`: Integrate packages

**Owns:** `main` (merges) and shared files.

- [ ] **Step 1:** Merge `--no-ff` in this order: schema, contracts, observability.
- [ ] **Step 2:** Apply the lanes' `Shared-file edits`:
  - `scripts/check-nexload-adoption.mjs` rows for `packages/schema/src/fields/semantic-fields.ts` and `packages/observability/src/index.ts`
  - docs path references for packages
  - add `"packages/schema", "packages/contracts", "packages/observability"` to `enforcedWorkspaces`
- [ ] **Step 3: Mock paths resolve.** For each `mock.module("<p>"` with a relative `<p>` in the repo, resolve it against the test file's directory, trying the extensions `.ts`, `.tsx` and `/index.ts`. Expected: every relative path resolves.
- [ ] **Step 4:** Run `bash gate.sh`. Expected: `FAILURES=0`; schema = baseline + 1, contracts = baseline + 2, observability = baseline + 2; the other workspaces equal baseline.
- [ ] **Step 5: Commit** `chore(repo): enforce doctrine names for packages`.

**Phase 3 review (conductor):** dispatch `[O]` with the `code-review` skill on `WAVE_BASE..HEAD`. Turn its findings into fix tasks `[S]` before Phase 4.

---

## Phase 4 — App structure (3 parallel lanes; the cms lane has 2 sequential tasks; then integrate)

### Task 4.1 `[O]`: Lane api (complete)

**Owns:** `apps/api/**`. The api is small; this lane does structure, renames, the `rpc.ts` split and default exports in one go.
**Interfaces:**
- The root oRPC router keeps the identical procedure tree.
- `src/index.ts` stays the server entry (Dockerfile and the `dev`/`build` scripts unchanged).

- [ ] **Step 1: Write the failing test** `apps/api/src/routes/rpc.test.ts`: `"root router exposes the same procedure paths"`. It walks the router object and asserts the sorted list of dotted procedure paths equals a literal array captured from the current `src/rpc.ts`. Capture the array before the move. Run it against the old router (import path `../rpc`); expected: PASS. Then point the import at `./rpc` (the new path, not yet existing); expected: FAIL.
- [ ] **Step 2:** Apply `api.md`: moves, renames, the `rpc.ts` split into module routers, the mount `src/routes/rpc.ts`, and conversion of `export default` in `lib/healthcheck.ts`. Move the existing `src/rpc.test.ts` per its map row.
- [ ] **Step 3:** Run `cd apps/api && bun test`. Expected: baseline + 1, 0 fail. Then run `bash gate.sh --no-db --ws apps/api`. Expected: `FAILURES=0`.
- [ ] **Step 4:** Check sizes: `git ls-files apps/api/src | grep -v test | xargs wc -l | awk '$1>250 && $2!="total"'`. Expected: no output.
- [ ] **Step 5: Commit** `refactor(api): adopt the nexload-way layout and split rpc routers by module`.

### Task 4.2 `[O]`: Lane cms, part 1 (root folders)

**Owns:** `apps/cms/**` except `apps/cms/src/modules/*/` internals.

- [ ] **Step 1:** Run the Payload fingerprint (Phase 0 Step 5) in the worktree. Expected: identical to `payload.baseline.txt`; this proves the harness itself.
- [ ] **Step 2:** Apply the `cms.md` folder rows for `lib`, `health`, `seed`, `scripts`, `test`, `types` and root files, using the user-approved D7 rulings. Update `apps/cms/package.json` `seed`, `seed:prod` and the lint `--ignore-pattern`. Convert `export default` in `health/healthcheck.ts`.
- [ ] **Step 3:** Run `bash gate.sh --no-db --ws apps/cms`. Expected: `FAILURES=0`; the cms count equals the **lane baseline** (Phase 0 Step 4).
- [ ] **Step 4: Commit** `refactor(cms): move root folders onto the nexload-way layout`.

### Task 4.3 `[O]`: Lane cms, part 2 (jobs, admin, module doors)

**Owns:** same as Task 4.2. It runs after 4.2 in the same worktree.

- [ ] **Step 1:** Move jobs into domain modules as `<what>.job.ts`. Move `components/payload/**` to `src/admin/**`. Update the component path strings in the Payload config.
- [ ] **Step 2:** Run `pnpm --filter cms generate:importmap`. Expected: the `importMap.js` diff changes only the path strings, with the same number of entries (8 `@/` references today).
- [ ] **Step 3:** Add `index.ts` to each cms module. Switch every cross-module deep import and every `payload.config.ts` import to the module `index.ts`.
- [ ] **Step 4:** Run the Payload fingerprint. Expected: byte-identical to `payload.baseline.txt`. Run `pnpm --filter cms generate:types`; expected: `git diff --exit-code apps/cms/src/payload-types.ts` exits 0.
- [ ] **Step 5:** Run `bash gate.sh --no-db --ws apps/cms`. Expected: `FAILURES=0`.
- [ ] **Step 6: Commit** `refactor(cms): register jobs and admin components from domain modules`.

### Task 4.4 `[S]`: Lane web structure

**Owns:** `apps/web/**`.

- [ ] **Step 1:** Apply the D4 folder renames with `git mv`. Move `shared/config`, `shared/layout` and `shared/testing` per `web-shared.md`. Update every `@/modules/<old>` specifier.
- [ ] **Step 2:** Create the shared doors (`shared/ui/index.ts`, `shared/lib/index.ts`, `shared/lib/server.ts`, plus `client.ts` if the map says so). Rewrite all 63 deep `@/shared/...` specifiers to the doors.
- [ ] **Step 3: Write the failing door test** `apps/web/src/shared/lib/doors.test.ts`: `"universal and client doors never re-export a server file"`. It reads the text of `shared/lib/index.ts`, `shared/lib/client.ts` (if present), `shared/ui/index.ts` and every `modules/*/index.ts` and `modules/*/client.ts`. It asserts that no `from "…"` specifier ends in `.server` and that none points at a module's `server` door. Run it before the door rewrite is complete; expected: FAIL. Run it after; expected: PASS.
- [ ] **Step 4:** Add to `apps/web/eslint.config.js` a `no-restricted-imports` pattern blocking `@/shared/ui/*` and `@/shared/lib/*`, except the doors.
- [ ] **Step 5:** Run `bash gate.sh --no-db --ws apps/web`, then `pnpm --filter web build`. Expected: `FAILURES=0` with web = baseline + 1; the build passes.
- [ ] **Step 6: Commit** `refactor(web): rename modules and route shared code through doors`.

### Task 4.5 `[S]`: Integrate app structure

- [ ] **Step 1:** Merge `--no-ff` in this order: api, cms (both commits), web.
- [ ] **Step 2:** Apply the `Shared-file edits`:
  - `check-nexload-adoption.mjs` rows for the api, cms and web paths
  - `check-payload-schema-coverage.mjs` root, if the cms modules path changed
  - docs path references
  - add `"apps/api"` to `enforcedWorkspaces`
- [ ] **Step 3:** Check that mock paths resolve (Task 3.4 Step 3).
- [ ] **Step 4:** Run `bash gate.sh --build` and the Payload fingerprint. Expected: `FAILURES=0`; counts = baseline plus the test files added so far (api + 1, web + 1, and the package additions); fingerprint identical.
- [ ] **Step 5: Commit** `chore(repo): enforce doctrine names for the api`.

**Phase 4 review (conductor):** `[O]` with `code-review` on `WAVE_BASE..HEAD`, then fix tasks `[S]`.

---

## Phase 5 — In-module renames (9 parallel lanes, then integrate)

Every lane applies only the `## Moves` rows inside its **Owns** directories, using `git mv`, and updates imports inside those directories and the module's door files. Because imports cross module boundaries only through doors, no other directory changes. A lane that finds an import from outside its directories writes it as a shared-file edit and does not touch it.

Steps, identical for each lane:

- [ ] **Step 1:** Apply the map rows for the owned directories (renames, `.client`/`.server` markers, `*.hooks.ts` → hook role files for cms, symbol renames per NM-05).
- [ ] **Step 2:** Run `node scripts/check-doctrine-names.mjs --report`. Expected: zero violations whose path is under the owned directories.
- [ ] **Step 3:** Run `bash gate.sh --no-db --ws <its app>`. Expected: `FAILURES=0`, app count unchanged from the Phase 4 integrate.
- [ ] **Step 4 (cms lanes only):** Run the Payload fingerprint. Expected: identical to baseline.
- [ ] **Step 5: Commit** `refactor(<app>): rename <modules> files to nexload-way roles`.

| Task | Model | Owns |
|---|---|---|
| 5.1 | `[S]` | `apps/cms/src/modules/{auth,carts,catalog,checkout}/` |
| 5.2 | `[S]` | `apps/cms/src/modules/{content,customers,inquiries,integration,notifications}/` |
| 5.3 | `[S]` | `apps/cms/src/modules/{orders,payments,refunds}/` |
| 5.4 | `[S]` | `apps/cms/src/modules/{reviews,settings,sms,wishlist,health}/`, `apps/cms/src/shared/`, `apps/cms/src/admin/` |
| 5.5 | `[S]` | `apps/web/src/modules/{auth,articles,carts}/` |
| 5.6 | `[S]` | `apps/web/src/modules/{checkout,content,custom-orders,inquiries}/` |
| 5.7 | `[S]` | `apps/web/src/modules/{landing,orders,account,reviews}/` |
| 5.8 | `[S]` | `apps/web/src/modules/catalog/` (63 files) |
| 5.9 | `[S]` | `apps/web/src/modules/site-chrome/`, `apps/web/src/shared/` |

### Task 5.10 `[S]`: Integrate renames

- [ ] **Step 1:** Merge `--no-ff` in task order 5.1 → 5.9.
- [ ] **Step 2:** Apply the `Shared-file edits`. Check that mock paths resolve (Task 3.4 Step 3).
- [ ] **Step 3:** Run `node scripts/check-doctrine-names.mjs --report`. Expected: `apps/cms` and `apps/web` violations only in files listed under `## Mounts` or `## Splits` that are not yet handled. If anything else remains, add a fix task `[S]`.
- [ ] **Step 4:** Run `bash gate.sh --build` and the Payload fingerprint. Expected: `FAILURES=0`; counts unchanged from Task 4.5; fingerprint identical.
- [ ] **Step 5: Commit** (only if the shared edits changed files) `chore(repo): update paths after the module renames`.

**Phase 5 review (conductor):** `[O]` with `code-review`, then fix tasks `[S]`.

---

## Phase 6 — Code shape (4 parallel lanes, then integrate)

### Task 6.1 `[O]`: Lane web mounts and defaults

**Owns:** `apps/web/src/app/**`, plus the new mount-owner files named in `web-shared.md` `## Mounts` inside their modules. Those are new files only; the lane does not edit other files in those modules.

- [ ] **Step 1:** For each `## Mounts` row:
  1. Move the logic to its module file.
  2. Export the logic from the module door.
  3. Reduce the `app/` file to re-exports such as `export { CartRoutePage as default, cartRouteMetadata as metadata } from "@/modules/carts";`, plus literal segment config.
- [ ] **Step 2:** Convert the remaining web default exports (`toman-icon`, `healthcheck.server`) if Task 5.9 left them; the lanes report it.
- [ ] **Step 3:** Run `pnpm --filter web build 2>&1 | sed -n '/Route (app)/,$p' > routes.after.txt && diff routes.baseline.txt routes.after.txt`. Expected: no diff in route paths or ○/◐/ƒ markers. Size columns may differ; compare with the size column stripped (`awk '{print $1,$2}'`).
- [ ] **Step 4:** Start the web preview against a running api and cms. Read `<title>` and `<meta name="robots">` on `/cart`, `/checkout` and one `/shop/<slug>`. Expected: equal to `main` at `nexload-way-start`, checked the same way before the lane starts.
- [ ] **Step 5:** Run `bash gate.sh --no-db --ws apps/web`. Expected: `FAILURES=0`.
- [ ] **Step 6: Commit** `refactor(web): reduce app routes to module mounts`.

### Task 6.2a `[O]`: Lane cms splits A

**Owns:** `apps/cms/src/modules/{payments,checkout,carts,catalog}/`.

- [ ] **Step 1:** Split `payment.operations`, `checkout.operations`, `catalog.operations` and `cart.operations` per `cms.md` `## Splits`. Move the largest unit first and measure again (CD-08). Private units become `_<what>.<role>.ts`. Keep the public operation names exported from the module door unchanged.
- [ ] **Step 2:** Check that every non-test file in the owned directories is at most 250 lines (`wc -l`). Expected: no file over 250.
- [ ] **Step 3:** Run the Payload fingerprint (expected: identical) and `bash gate.sh --no-db --ws apps/cms` (expected: `FAILURES=0`, count unchanged).
- [ ] **Step 4: Commit** `refactor(cms): split payment, checkout, cart and catalog operations`.

### Task 6.2b `[O]`: Lane cms splits B

**Owns:** `apps/cms/src/modules/{auth,orders,refunds,content,customers,notifications,sms}/` and the new home of `admin-localization`.

- [ ] **Step 1:** Split `auth.operations`, `order.operations`, `order-transitions`, `refunds`, `content.operations`, `customer.operations`, the `sms` delivery job, the `notifications` projector job and `admin-localization`, all under their new names from the map.
- [ ] **Steps 2–4:** As Task 6.2a. Commit `refactor(cms): split order, auth, refund, content, customer and job modules`.

### Task 6.3 `[O]`: Lane web splits

**Owns:** the web files listed under `## Splits` in `web-a.md`, `web-b.md` and `web-shared.md`, plus the new `_` siblings created next to them. If a split must touch another file of that module, list it in the report as a shared-file edit; the integrate task applies it.

- [ ] **Step 1:** Split each listed file by CD-08. A local unit over 15 lines with a hook, a `match` or its own props contract becomes a `_<what>.comp.tsx` (or `.hook.ts`, `.util.ts`) with a context name. `"use client"` moves to the smallest leaf (RE-05).
- [ ] **Step 2:** Check that every non-test web source file is at most 250 lines (`wc -l`). Expected: none over 250.
- [ ] **Step 3:** Run `bash gate.sh --no-db --ws apps/web` and `pnpm --filter web build`. Expected: `FAILURES=0`, count unchanged, build passes.
- [ ] **Step 4: Commit** `refactor(web): split oversized components by the helper ladder`.

### Task 6.4 `[S]`: Integrate code shape

- [ ] **Step 1:** Merge `--no-ff` in this order: 6.1, 6.2a, 6.2b, 6.3. Apply the `Shared-file edits` and check that mock paths resolve.
- [ ] **Step 2:** Add `"apps/cms", "apps/web"` to `enforcedWorkspaces`. Run `pnpm check-doctrine-names`. Expected: exit 0 for all six workspaces.
- [ ] **Step 3:** Run the repo-wide size check: `git ls-files 'apps/*/src/**' 'packages/*/src/**' | grep -E '\.(ts|tsx)$' | grep -v 'generated\|migrations\|\.test\.' | tr '\n' '\0' | xargs -0 wc -l | awk '$1>250 && $2!="total"'`. Expected: no output.
- [ ] **Step 4:** Check default exports: `git ls-files 'apps/*/src/**' 'packages/*/src/**' | grep -E '\.(ts|tsx)$' | grep -v '/src/app/\|/src/routes/\|/generated/\|/migrations/\|payload.config.ts\|config\.ts$\|proxy.ts\|instrumentation\|\.d\.ts$' | tr '\n' '\0' | xargs -0 grep -l 'export default'`. Expected: no output.
- [ ] **Step 5:** Check `switch`: `git ls-files 'apps/*/src/**' 'packages/*/src/**' | grep -v generated | tr '\n' '\0' | xargs -0 grep -l 'switch ('`. Expected: no output.
- [ ] **Step 6:** Run `bash gate.sh --build`, the Payload fingerprint and the route-table diff. Expected: `FAILURES=0`, fingerprint identical, no route diff.
- [ ] **Step 7: Commit** `chore(repo): enforce doctrine names in every workspace`.

**Phase 6 review (conductor):** `[O]` with `code-review`, then fix tasks `[S]`.

---

## Phase 7 — Enforcement, docs, final review

### Task 7.1 `[S]`: Doctrine ESLint (only if D1 approved and the SDK is published)

**Owns:** `apps/*/eslint.config.js`, `packages/*/eslint.config.*`, the six `package.json` `devDependencies` entries for `@nexload-sdk/eslint-config`, and `pnpm-lock.yaml`.

- [ ] **Step 1:** Bump `@nexload-sdk/eslint-config` in all six workspaces to the version the user published: `pnpm -r up @nexload-sdk/eslint-config@<version>`. Confirm `pnpm exec nexload-doctrine --help` prints the usage.
- [ ] **Step 2:** Enable `doctrine: true` in each workspace config. Use the SDK's `nexloadConfig` factory option; read `/Users/mm25zamanian/Codes/nexload-sdk/tools/eslint-config/src/factory.ts` for the exact call shape of the published version.
- [ ] **Step 3:** Run `pnpm lint 2>&1 | grep -o '\[[A-Z][A-Z]-[0-9]*\]' | sort | uniq -c`. If the total exceeds 40 findings, stop. Report the counts per rule and workspace so the conductor can create per-workspace fix lanes (`[S]`, Phase 6 lane pattern). Otherwise fix each at its cause; never add a disable comment.
- [ ] **Step 4:** Run `pnpm exec nexload-doctrine verify --base nexload-way-start` and `bash gate.sh`. Expected: verify exit 0 with no `failed` line; `FAILURES=0`. Report any `not run` line verbatim.
- [ ] **Step 5: Commit** `build(repo): enable nexload-way doctrine lint`.

### Task 7.2 `[S]`: Docs

**Owns:** `docs/architecture/**`, `docs/design/DESIGN-SYSTEM.md`, `docs/operations/**`, `AGENTS.md`, `apps/*/AGENTS.md`, `apps/*/README.md`, `apps/*/CONTRIBUTING.md`.

- [ ] **Step 1:** For every file in the Owns list, replace each source path that no longer exists with its new path from the maps. Find stale paths with `rg -o "(apps|packages)/[a-z-]+/src/[A-Za-z0-9_./()\[\]-]+" <file>` and test each with `test -e`.
- [ ] **Step 2:** In `docs/architecture/CODING-STANDARDS.md`, replace any file-naming or folder rule that conflicts with `nexload-way` by one pointer line to the skill. List the removed rules in the commit body.
- [ ] **Step 3:** Repeat the Step 1 search. Expected: every remaining cited path exists (`test -e` succeeds for all).
- [ ] **Step 4: Commit** `docs(repo): point architecture docs at the nexload-way layout`.

### Task 7.3 (conductor): Final verification and review

- [ ] **Step 1:** Run `bash gate.sh --build`, the Payload fingerprint, the route-table diff and `pnpm check-doctrine-names`. Expected: all clean. The test counts equal the Phase 1 baseline plus the added tests: schema + 1, contracts + 2, observability + 2, api + 1, web + 1.
- [ ] **Step 2:** In enola, run `generate_snapshot` then `diff_snapshot` against the Phase 0 baseline, and `query_insights` for cycles and layer violations. Expected: no new cycle and no new layer violation. Report any other finding to the user without fixing it.
- [ ] **Step 3:** Run the whole-branch review: `[O]` with the `code-review` skill on `nexload-way-start..HEAD`. The review inputs are this plan, the maps and the Global Constraints. Its findings get one fix wave (`[S]` lanes, `[O]` for rounds 4–5) and a scoped re-review.
- [ ] **Step 4:** Check the end state. `git branch --list` is unchanged from Phase 0 Step 2. `git worktree list` shows only the main checkout. `git status` shows no tracked changes. Then report to the user: the commit range `nexload-way-start..HEAD`, the gate output, and every `Ruling:` line. Do not use `superpowers:finishing-a-development-branch`, because the work is already on `main`. **Do not push without the user's word.**

---

## Wave map (for scheduling)

```text
P0 conductor+user ─► P1 [1.1] ─► P2 [2.1 ∥ 2.2 ∥ 2.3 ∥ 2.4 ∥ 2.5 ∥ 2.6] ─► 2.7 USER GATE
 ─► P3 [3.1 ∥ 3.2 ∥ 3.3] ─► 3.4 ─► review
 ─► P4 [4.1 ∥ (4.2→4.3) ∥ 4.4] ─► 4.5 ─► review
 ─► P5 [5.1 ∥ … ∥ 5.9] ─► 5.10 ─► review
 ─► P6 [6.1 ∥ 6.2a ∥ 6.2b ∥ 6.3] ─► 6.4 ─► review
 ─► P7 [7.1 ∥ 7.2] ─► 7.3 final review ─► finish (user decides)
```

Tasks 7.1 and 7.2 own disjoint files and may run as two lanes, but Task 7.1's Step 3 may expand into fix lanes. Run Task 7.2 after Task 7.1 if that happens.
