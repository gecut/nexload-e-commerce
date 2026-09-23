# Custom Hat Studio Demo Implementation Plan

> **For agentic workers:** Implement the approved frontend-only demo without changing API, CMS, schema, payments, or existing order behavior.

**Goal:** Add a polished Persian RTL guided custom-hat demo at `/custom-order/demo`.

**Architecture:** Keep routing in `src/app`, feature state/UI in `src/modules/custom-order`, and reuse existing design tokens/assets. The demo uses local React state, a fixed preview panel, four editable stages, and a simulated submission result.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tailwind/HeroUI-compatible tokens, existing Vazirmatn font and KolahatBox assets.

### Tasks

- [x] Add the thin route and module public entrypoint.
- [x] Add typed local mock data for models, templates, materials, colors, and placements.
- [x] Implement the client journey, persistent state, validation, local logo preview, bounded scale/offset controls, review, and simulated result.
- [x] Write the product specification and explicitly mark unresolved business decisions.
- [x] Run typecheck and scoped lint; full lint baseline recorded below.
- [x] Inspect browser at 1440 and 390 pixels: local PNG, options, bounded sliders, Persian-digit phone validation, back navigation and simulated submission.

## Verification notes

- Typecheck and feature-scoped lint pass; no rules are suppressed.
- Existing full-web lint failures in profile files are outside this feature.
- Manual browser inspection found header overlap and mobile stage scroll position; both corrected and inspected again.
- Direct drag/resize is intentionally replaced by bounded horizontal/vertical/scale sliders. Model artwork is schematic; original gray-hat photo remains a separate reference.
- No automated tests or test dependencies were added. Production build, real order/payment and physical-device touch testing are not claimed.
