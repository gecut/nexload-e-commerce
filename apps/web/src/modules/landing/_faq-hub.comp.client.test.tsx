import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { ContactChannel } from "@/modules/contact-channels";

import { FaqHub } from "./_faq-hub.comp.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};
const phone: ContactChannel = {
  bannerText: null,
  handle: "+982100000000",
  href: "tel:+982100000000",
  kind: "phone",
  label: "تلفن",
  placements: ["contact-page"],
};

function render(support: ContactChannel | null) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <FaqHub faqs={[]} supportChannel={support} />
    </AppRouterContext.Provider>,
  );
}

test("a phone support channel adds one tel button", () => {
  assert.match(render(phone), /982100000000/);
});

test("without a support channel there is no extra button", () => {
  assert.doesNotMatch(render(null), /982100000000/);
});
