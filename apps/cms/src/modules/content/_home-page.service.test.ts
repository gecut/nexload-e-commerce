import type { PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";

import { readHomePage } from "./_home-page.service";

const defaultPage = {
  bannerImage: null,
  heroVariant: "full",
  // The gallery of past work is hidden until staff show it.
  sections: [
    { key: "about", variant: "story" },
    { key: "brands", variant: "marquee" },
    { key: "categories", variant: "tiles" },
    { key: "products", variant: "band" },
    { key: "custom-order", variant: "panel" },
    { key: "banner", variant: "split" },
    { key: "articles", variant: "carousel" },
    { key: "faq", variant: "hub" },
  ],
};

/** Reads a page that Payload stores like this, and records the reads and the log lines. */
async function read(stored: unknown, isPreview = false) {
  const reads: Record<string, unknown>[] = [];
  const logged: unknown[][] = [];
  const req = {
    payload: {
      findGlobal: (args: Record<string, unknown>) => {
        reads.push(args);

        return Promise.resolve(stored);
      },
    },
    url: "https://cms.test/api/x",
  } as unknown as PayloadRequest;
  const page = await readHomePage(req, { isPreview }, (...entry) => { logged.push(entry); });

  return { logged, page, reads };
}

const sections = defaultHomeSections.map((section) => ({ ...section, id: section.key }));

test("a page that was never saved reads as the default page, without a warning", async () => {
  const { logged, page } = await read({});

  assert.deepEqual(page, defaultPage);
  assert.deepEqual(logged, []);
});

test("a visitor gets the visible sections in the order of staff, with their variant and the photo", async () => {
  const { logged, page, reads } = await read({
    _status: "published",
    bannerImage: { alt: "کلاه", filename: "banner.webp", height: 1080, id: 7, width: 1920 },
    heroVariant: "compact",
    sections: sections.toReversed().map((section) => ({
      ...section,
      variant: section.key === "products" ? "grid" : section.variant,
      visible: section.key === "products" || section.key === "faq",
    })),
  });

  assert.deepEqual(page.sections, [{ key: "faq", variant: "hub" }, { key: "products", variant: "grid" }]);
  assert.equal(page.heroVariant, "compact");
  assert.deepEqual([page.bannerImage?.id, page.bannerImage?.width], [7, 1920]);
  assert.deepEqual([reads[0]?.overrideAccess, reads[0]?.draft, reads[0]?.depth], [false, false, 1]);
  assert.deepEqual(logged, []);
});

test("a page that staff took off the site reads as the default page, also for a caller who may read drafts", async () => {
  const { logged, page } = await read({ _status: "draft", heroVariant: "compact", sections: [] });

  assert.deepEqual(page, defaultPage);
  assert.deepEqual(logged, []);
});

test("the preview gets the draft", async () => {
  const { page, reads } = await read({ _status: "draft", heroVariant: "compact", sections }, true);

  assert.equal(page.heroVariant, "compact");
  assert.deepEqual([reads[0]?.overrideAccess, reads[0]?.draft], [true, true]);
});

test("a broken list is repaired and gives one warning", async () => {
  const { logged, page } = await read({
    _status: "published",
    heroVariant: "full",
    sections: [{ key: "faq", variant: "hub", visible: true }, { key: "gone", variant: "x", visible: true }],
  });

  assert.equal(page.sections[0]?.key, "faq");
  assert.equal(page.sections.length, 8);
  assert.deepEqual(logged, [[
    "warn",
    { event: "content.home-page.repaired", scope: "sections", source: "published" },
    "Home page read with a repaired list of sections",
  ]]);
});
