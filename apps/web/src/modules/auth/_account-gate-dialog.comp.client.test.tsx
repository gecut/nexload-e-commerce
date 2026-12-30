import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { AccountGateInvite } from "./_account-gate-dialog.comp.client";
import { accountGateCopy } from "./_account-gate-reasons.comp";

const reasons = ["account", "checkout", "review", "stock-alert", "wishlist"] as const;

test("every gate reason has a title and a line on why", () => {
  for (const reason of reasons) {
    const copy = accountGateCopy(reason);
    assert.ok(copy.title.length > 0, reason);
    assert.ok(copy.body.length > 0, reason);
  }
});

test("the invitation promises under a minute and offers the phone sign-in", () => {
  const markup = renderToStaticMarkup(<AccountGateInvite onContinue={() => {}} onPasswordSignIn={() => {}} reason="wishlist" />);

  assert.ok(markup.includes("کمتر از یک دقیقه"));
  assert.ok(markup.includes("ادامه با شماره موبایل"));
  assert.ok(markup.includes(accountGateCopy("wishlist").title));
});
