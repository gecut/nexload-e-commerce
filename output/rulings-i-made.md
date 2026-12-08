# Rulings I made — remediation backlog (release 1 + final review)

Source: ledger `.superpowers/sdd/2026-12-04-remediation-backlog/progress.md`. Each line: decision — why — cost if wrong. Branch `remediation/final-review` at aa43f1d.


## Phase 01 — branch remediation/01-security-gate, base ae9f91b, approvals: none
- Ruling: P01-T4 integration test runs as skipped locally; RED/GREEN evidence via DB deferred until user starts Postgres — cost if wrong: atomic counter unproven until then.
- Std Important: clientIdentity 3-field block pasted 9x — Ruling: FIX-P01-1 helper `identityOf` — cost if wrong: small refactor.
- Std Minor: TrustedProxyHeader union duplicates zod enum — Ruling: fold into FIX-P01-1 (derive type from one tuple).
- Spec Important: x-forwarded-for first entry is client-controlled (SEC-5 "limits that hold") — Ruling: FIX-P01-2 use LAST entry; plan test literal "2.2.2.2" changes; spec outranks plan — cost if wrong: one test value.
- Spec Minor: cf-connecting-ip trusted from any peer — Ruling: FIX-P01-2 adds ops note: API reachable only through edge proxy.
- Std Important: 3 identical env-secret files — plan-mandated ("Three copies are intended"); packages/schema does not own env — Ruling: keep copies; FIX-P01-3 adds a header comment naming the other two copies.
- Std Minor (parked): verifyOtp commit-then-throw coupling; outer-transaction case — Ruling: park; needs DB test, revisit when TEST_DATABASE_URL available.
- Std Minor (parked): test-only exports, multi-assert tests (plan-mandated), 503 discloses missing token (spec 4.1 SEC-2 chooses 503 to match cms) — Ruling: park.

## Phase 02 — branch remediation/02-cache-invalidation (from 11511a9), approvals: granted (release 1)
- Ruling: option (b) — first commit a separate migration `staff_reset_password_requested_at` (additive nullable column, down drops it) that only fixes the pre-existing upgrade drift; then regenerate the T5 migration holding only the two enum rewrites + R-2 deletes — why: one concern per migration, the drift is required by the already-merged upgrade (prod lacks the column) — cost if wrong: one extra migration file; flagged to user as schema change outside the approval register (additive, branch only, not applied anywhere but the test DB).
- Std Important: revalidator.ts / revalidate route call createServiceLogger directly, bypassing app logging wrappers — Ruling: FIX-P02-1.
- Std Minor: skipRevalidate pasted on non-revalidating seed writes; productVariantTags==productLinkTags; tagTags/productTags names; zero-arg rules wrapped; stale .env.example WEB_URL comment; docs mix revalidate/expire — Ruling: FIX-P02-2 (one tidy commit).
- Std Minor: hook tests only count hooks — Ruling: FIX-P02-3 assert emitted tags for draft vs published.
- Spec Minor: CMS sender path never run end to end (OPS-1, R-17 single payload-hooks copy unproven) — Ruling: FIX-P02-4 E2E on test DB + web dev.

## Phase 03 — branch remediation/03-settings-foundation (from 23f74db), approvals: granted
- Std Important: reader schemas re-declare entity bounds/enums/defaults as literals — Ruling: FIX-P03-1 derive from exported entity tuples/bounds; type readers with z.infer; one readSettingsGlobal helper (third settings global arrives in P08/P11); rename global consts to *Global to stop the CommercePolicy name clash.
- Spec Minor -> raised: trust id/code pairs not validated in the global; spec U-1 says "Ranges and required pairs are validated in the global" — Ruling: FIX-P03-2 both-or-neither validation in the global + reader re-applies pattern/length (null on mismatch).

## Phase 04 — branch remediation/04-checkout-order-core (from 7c9d4f3), approvals: granted
- Ruling: keep the T6 merge retry loop (CART_MERGE_CUSTOMER_CART_UNSTABLE after 3) — real race with placeOrder, tested — cost if wrong: one helper.

## Phase 05 — branch remediation/05-payment-verification (from d42cb4b), approvals: granted
- Ruling: R-24 (in P05-preflight.md) option A — cancelled attempt on an expired order rejects with order-expired; T3 amends the T2 policy file — truthful copy for the main PV-1 case — cost: one rule + test.
- Ruling: two tracks — A (main checkout, only track with schema/migrations): 05 → 07 → 11 → 06 → 08 → 09 → 10; B (worktree .worktrees/web-track, apps/web only, no DB): 12 → 13 → 14 from the P11 tip; join: P15 branch from P10 tip + `git merge --no-ff` of the P14 branch, full verify, no push — plan's Depends-on lines allow it (07←01, 11←02,03, 06←05, 08←06, 09←04,08, 10←06,09, 12←07,11, 13←12, 14←13, 15←10,14); parallel schema phases would make conflicting migrations — cost: merge conflicts in apps/web/src/modules/orders/* at the join.
- Ruling: a track-B task that needs apps/cms, apps/api, packages/* or a migration halts and moves to track A — cost: a delayed web task.
- Ruling: from P07 use sdd-phase-v2.js (review N overlaps impl N+1; gate + Standards + Spec in parallel on a fixed tip); gate briefs with a doc step go in tasks as the last entry; P05-T7 doc step (SERVICE-BOUNDARIES.md) runs as its own task after the P05 run — the old gate is read-only — cost: none.
- Ruling: carry to P06-T5 — incident branch must not overwrite payments.paidAmount/paidAt before the refused transition, and an amount mismatch (R-14) gets an incident + refund instead of retrying forever — P06 owns refunds — cost: a stuck order visible in logs until P06.
- Ruling: keep the rejection_reason index (harmless, admin filtering) and the `payment.verification.incident` event name (R-9c) — cost: none.
- Ruling: leave orderSummaryContext's hasVerifyingAttempt parameter (R-6 design) — cost: callers must pass the flag.
- Ruling: accept `providerReference` (Zibal trackId) in global SAFE_KEY_SET — a gateway reference, not personal data (R-18 calls it non-secret) — cost: trackIds in logs.

## [A] Phase 07 — branch remediation/07-sessions-account (from 936d7ba), approvals: granted. Run wf_2ad0d72b-624 (task w0osj4qnc), v2 script, preflight P07-preflight.md.
- Ruling: accept the P07-T1 review-round-1 design — sessionVersion is stripped from every Payload update (beforeChange) and bumped by an afterChange SQL increment when the status leaves active, replacing sessionVersionAfterChange/R-5 — closes a stale-write race (an update carrying an old version could roll the version back) — cost: deviation from plan text; covered by session-version.integration.test.ts.
- Ruling: accept the API-level proof for P07-T5 (PATCH /customers/profile then auth.me on the test DB stack) instead of a browser preview — R-27's fallback; the form logic is typed and linted, the web track (P12+) previews the account pages — cost: an untested role=status message until the web track.

## [A] Phase 11 — branch remediation/11-legal-trust (from cb8ff1a), approvals: granted. Run wf_fe06c5ff-e3b (task wtsyayk2x), v2, preflight P11-preflight.md.
- Ruling: keep R-21 — legal and CMS pages enter the sitemap in the web track's SEO work (carry to P13/P16 whichever owns sitemap; else final review) — sitemap source for CMS pages needs a pages listing operation not approved in P11 — cost: new pages not in the sitemap until then.
- Ruling: getLanding vs getSiteChrome duplication carried to P12 (web data layer) — cost: two reads of the same fields.
- Ruling: waive the .design-context output for P11-T3 — the legal and content pages reuse the existing article layout; no new visual system — cost: none.
- Ruling: the parked P07 minors stay parked for the final review (R-24; not raised by the P11 review).
- Ruling: carry to P12 (web data layer) — `next build` needs a reachable CMS because prerender rethrows non-NOT_FOUND errors (R-18, also /portfolio, /cooperation before this phase); P12 decides the build-time behavior — cost: a build fails when the CMS is down.

## [B] Phase 12 — branch remediation/12-web-data-layer (worktree, from ac848e6), approvals: env vars only. Run wf_3487f2d4-c94 (task w75ra7qn6), v2 with root=worktree, preflight P12-preflight.md.
- Ruling: keep the address-output fix (54f935f) in P06 — it fixes a pre-existing HTTP 500 under z.encodeAsync on every address-returning operation and blocked P06-T4 verification; the new output is a stricter non-null canonical string the web already assumes, so no consumer breaks; the user approved all release-1 phases — cost if wrong: one contract change to revert/split before merge; flagged to the user in the report.
- Ruling: accept the localizeField description precedence change (R-4 intended it globally; side effect: mobile fields show their own description) — cost: admin help text differs on mobile fields.
- Ruling: park "one behavior per test / literal expectations" for the P06 integration tests to the final review — splitting DB tests now costs a full integration rerun per split for no behavior change — cost: coarser failure messages.
- Ruling: accept the root .env.example and docker-compose.prod.yml lines — preflight R-14 ordered them and P12 approvals are "env vars only"; name INTERNAL_API_URL follows the INTERNAL_CMS_URL pattern — cost: none.
- Ruling: the P12 end-to-end checks (cart ordering, late seed, signed-in redirects, landing carousels with data, two-tab sign-out) run at the join before P15, with cms+api on the test DB — track B has no DB — cost: defects found late.
- Ruling: park combined tests / computed expectations in P12 tests to the final review — cost: coarser failures.

## [A] Phase 08 — branch remediation/08-sms (from 09fc03d), approvals: granted (release 1). Carries: refund.* outbox rows wait for P08 (P06 R-14); payment.late-confirmed until P08 (P06 R-20).
- Ruling: accept the 2-line docs/architecture/SERVICE-BOUNDARIES.md edit (the isDefinedError table the brief named lives there, matches P12 R-35) — cost: none.

## [B] Phase 13 — branch remediation/13-web-design-system (worktree, from dda2bfd), approvals: none needed (look changes on purpose).
- Ruling: remove COMMERCE_SMS_BASE_URL (FIX-P08-3) — approvals list only SMS_SETTINGS_ENCRYPTION_KEY and COMMERCE_SMS_API_KEY; a fixed URL needs no config; tests inject baseUrl — cost: none.
- Ruling: admin-low-stock template has no producer in P08 — carry to P10 (catalog/inventory); if no release-1 phase emits it, remove it in the final review — cost: an unused setting group meanwhile.
- Ruling: park one-behavior test splits (kavenegar-client, request-otp, sms-tokens tests) to the final review.

## [A] Phase 09 — branch remediation/09-shipping-tax (from f699a32), approvals: granted (release 1).
- Ruling: P09-T6 (checkout page reads the single preview, apps/web) is deferred to the join — it runs on the merged tree right after `git merge --no-ff` of track B and before P15, as task P09-T6J — because track B rewrote the checkout page in P12 (server first data, checkout-panel.tsx) and sweeps its classes in P13/P14; doing it on track A guarantees a hard merge conflict. P09-T4 must keep track A's apps/web compiling (check-types, bun test) with the smallest adapter edits, listed in its report — cost: the checkout page uses the old preview calls until the join.
- Ruling: accept the two red intermediate commits (1903b15, 3153bfb) — fixing them needs a history rewrite, which is destructive and needs user approval; only the token lint is red there, the join merge is --no-ff, bisect can skip them — cost: bisect skips two commits.
- Ruling: keep the responsive --text-display (1.75rem below 48rem, 2.5rem from 48rem; review round 1 ef2a2e6) — the fixed 2.5rem wrapped the mobile hero to 5 lines; P17 tunes the scale — cost: display = page-title size below 768 px until P17.
- Ruling: `pnpm --filter web build` fails without a reachable CMS on /about-us prerender (CMSClientTimeoutError) — same precondition as P11/P12 R-41; the build runs at the join with the local CMS on the test DB — cost: build not proven on track B.
- Ruling: amend P09 R-7 — keep the seed-production.ts provider/paymentMode edit (a re-run would otherwise leave provider at its default) — cost: none.
- Ruling: freeAbove 0 means "always free" (spec formula; field is nullable with no default, null = no threshold); FIX-P09-1 adds the test and doc line — cost: an admin who typed 0 for "none" now gives free shipping.
- Ruling: carry of admin-low-stock producer amended from P10 to P20 (P09 R-23); P20 is not approved for release 1, so the final review removes the template or records it — cost: unused setting group.
- Ruling: park the P09 test one-behavior splits and literal 31 to the final review.

## [B] Phase 14 — branch remediation/14-web-shared-primitives (worktree, from ba12f24).
- Ruling: withdraw FIX-P09-2 item 5 under P09 R-18 — R-18 keeps raw column names out of lockOrderForUpdate on purpose; the findByID under the row lock is correct and costs one read per transition — cost: one extra read per transition.

## [A] Phase 10 — branch remediation/10-orders-catalog (from c799075), approvals: granted (release 1). Carries: apps/api maps CMSOperationError (missing order 404, P12 R-15); admin refund panel (P06 R-26, P10-T5).
- Ruling: P10-T2 (storefront order list and detail, apps/web) and the apps/web step of P10-T3 (product-reviews.tsx) are deferred to the join as P10-T2J and P10-T3W, run on the merged tree after P09-T6J — track B changed orders-page (P12 paging), sweeps classes (P13), adds the order status chip primitive W-C9 and splits product-reviews (P14 SPL-3); doing them on track A guarantees merge conflicts. P10-T1/T3 add contract fields additively and keep track A's apps/web compiling with the smallest adapter edits (listed) — cost: storefront shows the new order/review fields only after the join.
- Ruling: accept the SERVICE-BOUNDARIES.md payload-operations/errors row widening to apps/cms admin components (the panel needs isCMSOperationError; same reason as R-18) and the product sidebar placement of reviewCount/ratingSum — cost: none.
- Ruling: option B — a typed seed helper adds the empty review aggregates in one place; reject typescriptSchema required:false (weakens the read type) — cost: create sites still pass 0 explicitly where the helper does not fit. FIX-P10-3 does it; 3da117b is reviewed by the fix-wave code review (range 41cf1cf..tip) since its task review never ran.
- Ruling: accept the setTrackingCode disableErrors 404 change in FIX-P10-1 (same defect as runStaffTransition) — cost: none.
- Ruling: park to the final review — upsert generic casts (generic-slug limit), cms-error-codes test reads the private oRPC errorMap, multi-behavior tests, seven remaining relationId copies with other signatures, CMS has no browser logger (catch{} documented); getStaffView authorization rests on staffOperationAccess like its siblings.
- Ruling: the support phone controls wrap only the number in Ltr (FIX-P14-1) instead of accepting the T4 dir=ltr exception — cost: none if the icon order holds.
- Ruling: park to the final review — ProductActions isInCart six branches (split AddActions/InCartActions), PurchaseSummary/MobilePurchaseBar prop clump, review dialog 12 props, StarRating x3 and ChoiceTile x3 extraction, nested ternaries (Breadcrumbs, ReviewList, tier hint, discount label) and the ternary-vs-match inconsistency, _purchase-state.test multi-behavior test — cost: smells stay until the final review.
- Ruling: about/portfolio/contact long Persian literals (<=171 chars; BSD awk counts bytes) accepted — cost: none.
- Ruling: accept the customer cancel deadline read moving from inside applyOrderTransition (under the row lock) to the cancel handler's pre-transaction policy read — the handler already used that read for reasonRequired and the summary; the deadline is a global setting — cost: an admin policy change in the milliseconds between read and lock is not seen.
- Ruling: park to the final review — order-lifecycle.test.ts type-level test relies on @ts-expect-error under pnpm check-types (needs a comment); the review-lock WeakMap assumes Payload passes one req to beforeChange/afterChange on every update path (bulk update by where unverified) — cost: none now.
- Ruling: accept LOW_STOCK_THRESHOLD = 5 (CMS policy default and the summary copy) — the variant tile cutoff moves 3 -> 5 — cost: tiles say "low stock" earlier; final review may carry the policy value through the product contract.
- Ruling: accept the address dialog's server error as a form-level StatusMessage (not one field's error slot) — cost: none.
- Ruling: accept the phone controls keeping dir=ltr with only the number in Ltr (icon order) — cost: none.
- Ruling: park to the final review — isMaterial Set vs .some guard style; contact/supplier form scaffolding share; the StatusMessageState widening to 4 extra files (accepted, behavior-preserving); caret jump on async value (no visible flicker).
- Ruling: park to the final review — password-reset-form.tsx:61 status text hardcodes ۶ beside OTP_LENGTH; RadioTile aria-label/style props have no caller; DESIGN-SYSTEM.md not prettier-formatted (prettier would rewrite ~50 table lines; style-only commit); no markup test pins the FAQ chip min-h-control-sm and the catalog trigger hit-area; TextButton aria-label rule documented, not type-enforced — cost: small drift risk until the final review.

## [JOIN] branch remediation/15-money-path-pages from af9c138 (P10 tip).
- Ruling: add JOIN-W1 — track A's _refund-destination-form.tsx / _refund-list.tsx predate the P13/P14 rules (raw Alert breaks the "only StatusMessage uses Alert" check, hand-built fields, text-sm) — cost: one extra task.
- enola Stop-hook report (2026-12-05 18:2x, during join run): PASS, no policy, 8 new findings + worsened ones. New: cycle 3 modules (apps/web/src/modules/auth); cycle 11 modules (packages/schema/src); dependency-depth apps/cms/src/app/(payload) 8; exported-surface apps/cms/src/migrations 29/29, apps/web/src/modules/content 20/23; god-class relationId (18), requireCustomer (24), resolveTraceId (19), hasValidCustomerAssertion (21, also hotspot); package-metrics apps/web/src/shared/lib Ca=35; dead-code canCancelOrder (order-policy.ts:31), immutableServerField (review.collection.ts:11), orderStatusClass (order-status.ts:13). Worsened depth: apps/api 5→9, web app 8→13, storefront 9→14, checkout 6→12, contact 7→12, custom-order/demo 6→11, profile/orders. Caveat: baseline pinned 2026-12-03 by another session. Ruling: per user's standing decision, accepted for now only; ALL go into FIX-ENOLA-FINAL (real code change, fresh snapshot, shown to user). Migrations exported-surface is Payload-generated: FIX-ENOLA-FINAL must decide a code-level remedy or ask the user, never an ignore glob.

## Join run result (werxcu27o / wf_f08a8710-5a7), tip 04ab70a
- The E2E «NOT CHECKED» list → P17-T3 release-1 E2E. Ruling: P17 E2E recreates the TEST DB (nexload_commerce_test only) fresh before seeding, because it is polluted with fixtures.

## Phase 16 — Account and content pages
- Gate: every command exit 0, but the gate agent marked passed=false because of check 16. Ruling: check 16 (`rg text-caption|text-label`) was a controller-authored false positive. It matched the token definitions `--text-caption`/`--text-label` and `@utility type-*` in globals.css, which are legitimate, and found no class usage. Gate counts as PASSED.

## Phase 17 — Visual pass
- Ruling: the Persian messages added to packages/contracts refund-destination (out of brief) are reverted; UI copy belongs in web, contracts keep the bounds. — cost if wrong: api 400 text stays English (it was English before).
- Ruling: the freight tile must use ShippingAmount (one rule, one wording «پرداخت هنگام تحویل»), not a second «پس‌کرایه» copy.
- FIX-P17-3 (wpdk9myth / wf_bf2500d7-2c0) 4b48c4d..22a2b60: COMPLETE, review clean (0 rounds). Gate passed=false only on checks 15/16. Ruling: both are controller-authored false positives (15 matched a negative test assertion `!html.includes("پس‌کرایه")`; 16 matched REMOVED lines; restricted to added lines rg exits 1). Gate counts as PASSED. Gate-fix agents committed nothing.
- Ruling: refund holderName contract now carries no Persian copy (reverted per earlier ruling) and exports refundHolderNameBounds; shape unchanged.

## Final review (pending): whole-branch review + FIX-ENOLA-FINAL
- Ruling: ONE fix wave on new branch remediation/final-review (from 22a2b60) with 5 sequential units: FINAL-1 security (C0, C1, C2 + web auth cycle E3), FINAL-2 web money (C3-C6), FINAL-3 build/seed (C7/C9 via Suspense+connection keeping R-41's no-baked-fallback goal; C10 seed deletion + guard test — seed change outside P17's R-6 but a security blocker), ENOLA-F1 cms cycles + admin preview localhost bug (E0, E1, E2, E5), ENOLA-F2 dead code + surfaces (E6-E11). — cost if wrong: one more wave.
- Ruling: enola (c) items need a user decision (no honest code change): health route duplicates across two apps, kolahat importer outbound calls, 8 god-class shared helpers, dependency-depth >= 5, migrations 29/29, package-metrics Ca, ~480 framework/type-only orphans, planned APIs (imageField, limitedTextarea, FormCheckbox), 22 bounded loops. Also E4 (rename contracts/src/api -> bff, tool-motivated) asked of the user, not done.
- Final fix wave (w9y0cnqvp / wf_7c279ee6-d2c) 22a2b60..f95a8e7 (15 commits): FINAL-1/2 COMPLETE after 1 review round each; FINAL-3, ENOLA-F1, ENOLA-F2 review clean. Gate passed=false only on check 17. Ruling: controller-authored false positive — matches are pre-existing test fixtures in wishlist.integration.test.ts; production source has no localhost:3000. Gate counts as PASSED. Code review of the wave: 0 Critical/Important; 16 Minor + 12 task Minors -> backlog (final-review-findings.md "Fix-wave Minors").
- Ruling: C3 maps every CONFLICT during a new-code preview to «این کد تخفیف معتبر نیست.» because the contract cannot tell DISCOUNT_NOT_FOUND from a stock conflict; backlog item: a defined DISCOUNT_NOT_FOUND error in the contract (needs contract approval). — cost if wrong: a stock conflict during code entry reads as a bad code.
- Ruling: RATE_LIMITED still answers HTTP 500 (pre-existing, contract has no status); 429 is a contract change -> backlog. — cost if wrong: clients see 500 for throttling.

## Final review 2 (22a2b60..3228d36): 0 Critical, 0 Important, 8 Minor (final-review-2.md). All C-items resolved except C11 (owner prod count).
- Ruling: fix M1, M2, M3 (stop-gap without contract change), M5, M6, M7, M8 in one wave FINAL2 — user asked for a final fix stage and each is cheap — cost if wrong: small extra diff.
- Ruling: M4 stays an owner action (confirm edge proxy/Cloudflare, set API_TRUSTED_PROXY_HEADER); RATE_LIMITED→429 stays backlog per earlier ruling — cost if wrong: CGNAT users see 500 on OTP limit.
- Ruling: M1 left as is (missing legal page streams 200+noindex) — with Cache Components a request-time 404 cannot set status after the shell; only a prerender CMS fetch (removed by FINAL-3) or a proxy.ts CMS lookup could — cost if wrong: soft-404 on empty legal pages, crawlers drop them anyway via noindex.
- Ruling: reverted eaa89e4 (M3) in a1f190c — it removed the inline discount-field error for every wrong code (FINAL-2 blocker fix) to fix a rare stock-conflict mislabel — cost if wrong: shopper with an out-of-stock line sees "invalid code"; DISCOUNT_NOT_FOUND contract error stays backlog.
- Ruling: F2 (after() without try/finally) and F3 (no test that about failure is uncached) parked to backlog — test-only hygiene, re-review confirmed behavior from code — cost if wrong: a failed restore step on the test DB skips the rest.
