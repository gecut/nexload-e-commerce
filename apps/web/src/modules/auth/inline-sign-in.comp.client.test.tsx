import type { SkippedCartItem } from "@repo/contracts/cms";

import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { authDestination } from "./_destination.util";
import { useInlineSignInCompletion } from "./_inline-sign-in-completion.feature.client";
import { InlineSignIn } from "./inline-sign-in.comp.client";

type Completion = ReturnType<typeof useInlineSignInCompletion>;

function recordingRouter() {
  const calls = { push: 0, refresh: 0, replace: 0 };
  const router = {
    back: () => {},
    bfcacheId: "0",
    forward: () => {},
    prefetch: () => {},
    push: () => {
      calls.push += 1;
    },
    refresh: () => {
      calls.refresh += 1;
    },
    replace: () => {
      calls.replace += 1;
    },
  };

  return { calls, router };
}

function CompletionProbe({
  onRender,
  onSignedIn,
}: {
  onRender: (completion: Completion) => void;
  onSignedIn: () => void;
}) {
  onRender(useInlineSignInCompletion({ onSignedIn }));

  return null;
}

/** Renders the completion hook once and hands back what it returned, as `useOtpSignIn` receives it. */
function renderCompletion(onSignedIn: () => void) {
  const { calls, router } = recordingRouter();
  const captured: { value?: Completion } = {};

  renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <CompletionProbe
        onRender={(value) => {
          captured.value = value;
        }}
        onSignedIn={onSignedIn}
      />
    </AppRouterContext.Provider>,
  );
  const completion = captured.value;
  assert.ok(completion);

  return { calls, completion };
}

test("the inline sign-in opens on the phone field, with no card, heading or brand panel of its own", () => {
  const { router } = recordingRouter();
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <InlineSignIn onSignedIn={() => {}} />
    </AppRouterContext.Provider>,
  );

  assert.match(html, /placeholder="۰۹۱۲۳۴۵۶۷۸۹"/);
  assert.match(html, /دریافت کد تأیید/);
  assert.doesNotMatch(html, /<h[1-6]\b/);
  assert.doesNotMatch(html, /\bform-card\b/);
  assert.doesNotMatch(html, /<aside\b/);
});

test("a successful verify for a complete profile calls onSignedIn once and never navigates", () => {
  let signedIn = 0;
  const { calls, completion } = renderCompletion(() => {
    signedIn += 1;
  });

  // What `useOtpSignIn` passes after `verifyOtp` resolves for a complete profile with no return url.
  completion.completeSignIn(
    authDestination({ requiresProfileCompletion: false, returnUrl: null }),
    [],
  );

  assert.equal(signedIn, 1);
  // The storefront refreshes the page by the event of the sign-in, so a second refresh here would only cost a request.
  assert.equal(calls.refresh, 0);
  assert.equal(calls.push, 0);
  assert.equal(calls.replace, 0);
});

test("a profile that needs a name or a skipped cart line waits in place instead of signing in or navigating", () => {
  let signedIn = 0;
  const { calls, completion } = renderCompletion(() => {
    signedIn += 1;
  });
  const skipped: SkippedCartItem[] = [
    { reason: "out-of-stock", title: "کلاه", variantId: 7 },
  ];

  completion.completeSignIn(
    authDestination({ requiresProfileCompletion: true, returnUrl: null }),
    undefined,
  );
  completion.completeSignIn("/profile", skipped);

  assert.equal(signedIn, 0);
  assert.equal(calls.push, 0);
  assert.equal(calls.refresh, 0);
});
