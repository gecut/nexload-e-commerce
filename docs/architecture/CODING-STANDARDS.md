# Coding standards

## Branching: ts-pattern

`ts-pattern` 5.9.2 is a dependency of `packages/contracts`, `packages/schema`, `apps/api`, `apps/cms` and `apps/web`. Load the `ts-pattern` skill (`.claude/skills/ts-pattern/SKILL.md`, mirrored in `.agents/skills/ts-pattern/`) before you write or review branching over unions.

- Use `match(value).with(...).exhaustive()` for discriminated unions, enum-like string unions, order/payment/cart status values and Payload `blockType` values.
- `.exhaustive()` is the default. Use `.otherwise()` only when the input is open, and write a comment that says why the input is open.
- Use `P.union`, `P.string` and `P.select()` instead of nested `if` statements over the same value.
- Use `isMatching(pattern)` for a type guard at a trust boundary only after Zod has parsed the input. ts-pattern does not replace Zod.
- Do not use `match` for a single boolean `if`.

Current state: the two former `switch` statements (`apps/web/src/modules/shop/_catalog-state.ts`, `apps/web/src/modules/shop/_catalog-draft.ts`) use `match`. Existing `else if` chains are not converted yet.
