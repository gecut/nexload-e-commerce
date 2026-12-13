import type { Metadata } from "next";

import assert from "node:assert/strict";
import test from "node:test";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

mock.module("server-only", () => ({}));
mock.module("next/font/google", () => ({ Vazirmatn: () => ({ variable: "" }) }));
mock.module("@/shared/lib/env.constants.server", () => ({
  webEnv: {
    apiInternalUrl: "https://api.kolahat.example/rpc",
    cmsUrl: "https://cms.kolahat.example",
    healthcheckToken: "",
    nodeEnv: "test",
    revalidationSecret: "s".repeat(32),
    siteUrl: "https://kolahat.example",
  },
}));

const { generateMetadata: generateCustomOrderMetadata } = (await import(
  "@/app/(storefront)/custom-order/page"
)) as { generateMetadata: () => Promise<Metadata> };

const { metadata: customOrdersListMetadata } = (await import(
  "@/app/(storefront)/profile/custom-orders/page"
)) as { metadata: Metadata };

const { metadata: customOrderDetailMetadata } = (await import(
  "@/app/(storefront)/profile/custom-orders/[id]/page"
)) as { metadata: Metadata };

test("/custom-order metadata has Persian title, description, canonical, and is indexable", async () => {
  const metadata = await generateCustomOrderMetadata();

  assert.equal(metadata.title, "سفارش اختصاصی کلاه با طرح شما");
  assert.equal(
    metadata.description,
    "مدل، پارچه و رنگ را انتخاب کنید و قیمت را همان لحظه ببینید.",
  );
  assert.equal(metadata.alternates?.canonical, "/custom-order");
  assert.equal(
    metadata.robots === undefined
      || (typeof metadata.robots === "object"
        && metadata.robots !== null
        && metadata.robots.index !== false),
    true,
  );
});

test("profile custom-order routes are marked noindex", () => {
  for (const metadata of [customOrdersListMetadata, customOrderDetailMetadata]) {
    assert.equal(
      typeof metadata.robots === "object"
        && metadata.robots !== null
        && metadata.robots.index === false,
      true,
    );
  }
});

const { viewport: customOrderViewport } = (await import(
  "@/app/(storefront)/custom-order/page"
)) as { viewport: unknown };

test("/custom-order lets Android shrink the page above the keyboard and paints a white status bar", () => {
  assert.deepEqual(customOrderViewport, { interactiveWidget: "resizes-content", themeColor: "#ffffff" });
});
