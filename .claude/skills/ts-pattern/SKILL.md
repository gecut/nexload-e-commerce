---
name: ts-pattern
description: Use when writing or reviewing branching over unions, statuses, variants or `switch`/`else if` chains in this repository. Decides when ts-pattern v5 `match(...).exhaustive()` is required, when `.otherwise()` is allowed, and how it composes with Zod at trust boundaries.
---

# ts-pattern

Project-local skill. `ts-pattern` 5.9.2 is a dependency of `packages/contracts`, `packages/schema`, `apps/api`, `apps/cms` and `apps/web`.

## Rule

1. Use `match(value).with(...).exhaustive()` for discriminated unions, enum-like string unions, order/payment/cart status values and Payload `blockType` values.
2. `.exhaustive()` is the default. Use `.otherwise()` only when the input is open (for example a provider code or a free-form string), and write a comment that says why the input is open.
3. Use `P.union`, `P.string`, `P.select()` and object patterns instead of nested `if` statements over the same value.
4. Use `isMatching(pattern)` for a type guard at a trust boundary only after Zod has parsed the input. ts-pattern does not replace Zod: Zod validates and normalizes untrusted input, ts-pattern branches on the trusted result.
5. Do not use `match` for a single boolean `if`. A plain `if` is clearer.
6. Do not write a new `switch` statement or an `else if` chain over a union. Convert one when you touch it.

## Decision flow

| Situation | Use |
| --- | --- |
| Value has a closed union type and every member needs a result | `match(value)...exhaustive()` |
| Several members share one result | `.with(P.union("a", "b"), ...)` or `.with("a", "b", ...)` |
| Need a field of the matched variant | Destructure the handler argument, or `P.select()` |
| Input type is open (`string`, provider payload) | Zod parse first; then `match`. `.otherwise()` with a comment only if the parsed type is still open |
| One condition, two outcomes | plain `if` or a ternary |

Each handler returns a value. Do not mutate outer variables from handlers; return the new state and assign once.

## Examples from this repository

### 1. Discriminated union of actions (`apps/web/src/modules/shop/_catalog-state.ts`)

```ts
const next = match(action)
  .with({ type: "search" }, ({ query }) => ({
    pathname: categoryPathname,
    state: { ...base, q: query.trim(), page: 1 },
  }))
  .with({ type: "sort" }, ({ sort }) => ({
    pathname: categoryPathname,
    state: { ...base, sort, page: 1 },
  }))
  .with({ type: "reset" }, () => ({
    pathname: "/shop",
    state: readCatalogState(new URLSearchParams()),
  }))
  // "filters" and "page" are handled the same way in the source file.
  .exhaustive();
```

Adding a member to `CatalogAction` now fails `pnpm check-types` until the new member is handled.

### 2. String union (`apps/web/src/modules/shop/_catalog-draft.ts`)

```ts
return match(scope)
  .with("category", () => ({ category: draft.category }))
  .with("price", () => ({ min: draft.min, max: draft.max }))
  .with("tags", () => ({ tag: draft.tag }))
  .with("all", () => ({
    min: draft.min, max: draft.max, tag: draft.tag,
    ...(draft.category === initial.category ? {} : { category: draft.category }),
  }))
  .exhaustive();
```

### 3. Shared outcome for several members (`CatalogDraftScope` in the same file)

`emptyDraft` tests `scope === "category" || scope === "all"` for each field. When such a test is converted, group the members with `P.union`:

```ts
import { match, P } from "ts-pattern";

const clearsCategory = match(scope)
  .with(P.union("category", "all"), () => true)
  .with(P.union("price", "tags"), () => false)
  .exhaustive();
```

## Review checklist

- No new `switch` statement or `else if` chain over a union.
- Every `match` ends with `.exhaustive()`, or `.otherwise()` with a comment that explains the open input.
- Untrusted input passes a Zod schema before any `match` or `isMatching`.
- `match` is not used for one boolean condition.
- Verify with `pnpm check-types`.
