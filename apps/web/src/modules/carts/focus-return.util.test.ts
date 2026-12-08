import assert from "node:assert/strict";
import test from "node:test";

import {
  cartFocusReturnProps,
  resolveCartFocusReturn,
} from "./focus-return.util";

type Fake = {
  getClientRects(): { length: number };
  isConnected: boolean;
  name: string;
};

function element(
  name: string,
  options: { connected?: boolean; visible?: boolean } = {},
): Fake {
  return {
    getClientRects: () => ({ length: options.visible === false ? 0 : 1 }),
    isConnected: options.connected ?? true,
    name,
  };
}

function scope(byRole: Record<string, Fake[]>) {
  return {
    querySelectorAll(selector: string) {
      const role = /="(\w+)"/.exec(selector)?.[1] ?? "";

      return byRole[role] ?? [];
    },
  };
}

test("focus returns to the opener while it is still in the document", () => {
  const opener = element("add");

  assert.equal(
    resolveCartFocusReturn(
      opener,
      scope({ replacement: [element("checkout")] }),
    ),
    opener,
  );
});

test("a removed opener hands focus to the visible control that replaced it", () => {
  const hidden = element("mobile-checkout", { visible: false });
  const shown = element("checkout");

  assert.equal(
    resolveCartFocusReturn(
      element("add", { connected: false }),
      scope({
        replacement: [hidden, shown],
        trigger: [element("header-cart")],
      }),
    ),
    shown,
  );
});

test("without a replacement, focus goes to the header cart button", () => {
  const header = element("header-cart");

  assert.equal(
    resolveCartFocusReturn(
      element("add", { connected: false }),
      scope({ trigger: [header] }),
    ),
    header,
  );
});

test("with no target at all, the drawer keeps its default", () => {
  assert.equal(resolveCartFocusReturn(null, scope({})), true);
});

test("cartFocusReturnProps spreads the attribute resolveCartFocusReturn looks up", () => {
  assert.deepEqual(cartFocusReturnProps("replacement"), {
    "data-cart-focus-return": "replacement",
  });
  assert.deepEqual(cartFocusReturnProps("trigger"), {
    "data-cart-focus-return": "trigger",
  });
});
