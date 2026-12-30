import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { cmsOperations } from "@repo/contracts/cms";
import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";
import { createLocalReq } from "payload";

import { createFixtureVariant, fixtureOperationErrors } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const slug = "home-page";
  const { cmsEnv } = await import("@/shared/lib");
  const { createPreviewToken } = await import("./_preview-token.service");
  const { getLanding } = await import("./_landing.operations");
  const made: { collection: "brands" | "media"; id: number }[] = [];

  const clear = async () => {
    await database.db.deleteVersions({ globalSlug: slug, where: {} } as never);
    await database.db.drizzle.execute(sql`DELETE FROM home_page`);
  };

  after(async () => {
    await clear();
    for (const { collection, id } of made.toReversed()) {
      // The products of the fixtures stay, as in every other test, so only their brand goes.
      if (collection === "brands") await database.db.drizzle.execute(sql`UPDATE products SET brand_id = NULL WHERE brand_id = ${id}`);
      await database.db.deleteOne({ collection, where: { id: { equals: id } } });
    }
  });

  const landing = async (previewToken?: string) => {
    const req = await createLocalReq({ context }, database);

    (req as { url?: string }).url = "http://localhost:3000/api/commerce/content/getLanding";
    const result = await getLanding({
      errors: fixtureOperationErrors,
      input: previewToken === undefined ? {} : { previewToken },
      operation: undefined as never,
      req,
    });

    // What the CMS sends is what its contract says, and no more.
    return cmsOperations.content.getLanding.output.strict().parse(result);
  };

  const createPhoto = async () => {
    const photo = await database.db.create({
      collection: "media",
      data: { alt: "تصویر", filename: `fixture-${randomUUID()}.webp`, height: 1080, mimeType: "image/webp", width: 1920 },
    });

    made.push({ collection: "media", id: Number(photo.id) });

    return Number(photo.id);
  };

  const createBrand = async (title: string, logo: null | number) => {
    const brand = await database.create({
      collection: "brands",
      context,
      data: { logo, slug: `fixture-${randomUUID()}`, slugLock: false, title },
      overrideAccess: true,
    });

    made.push({ collection: "brands", id: brand.id });

    return brand.id;
  };

  const sectionsWith = (visibleKeys: string[]) => (
    defaultHomeSections.map((section) => ({ ...section, visible: visibleKeys.includes(section.key) }))
  );

  test("the brands are those with a logo and a published product, by title", async () => {
    const logo = await createPhoto();
    const second = await createBrand("بهار", logo);
    const first = await createBrand("آفتاب", logo);
    const withoutLogo = await createBrand("پاییز", null);
    const withDraftOnly = await createBrand("تابستان", logo);

    for (const brand of [second, second, first, withoutLogo]) {
      await createFixtureVariant(database, { product: { brand }, published: true, stockQuantity: 1 });
    }
    await createFixtureVariant(database, { product: { brand: withDraftOnly }, stockQuantity: 1 });
    const mine = [first, second, withoutLogo, withDraftOnly];
    const brands = (await landing()).brands.filter(({ id }) => mine.includes(Number(id)));

    assert.deepEqual(brands.map(({ id }) => id), [first, second]);
    assert.equal(brands[0]?.logo.id, logo);
  });

  test("the home page brings its own content only: the frame around it comes with getSiteChrome", async () => {
    assert.deepEqual(
      Object.keys(await landing()).toSorted(),
      ["brands", "categories", "faqs", "featuredProducts", "home", "latestArticles"],
    );
  });

  test("a visitor gets the published page, and only a valid token gets the draft", async () => {
    await clear();
    const bannerImage = await createPhoto();

    await database.updateGlobal({
      context,
      data: { _status: "published", heroVariant: "full", sections: sectionsWith(["faq"]) },
      overrideAccess: true,
      slug,
    });
    await database.updateGlobal({
      context,
      data: { bannerImage, heroVariant: "compact", sections: sectionsWith(["banner"]) },
      draft: true,
      overrideAccess: true,
      slug,
    });
    const token = createPreviewToken({ now: Date.now(), secret: cmsEnv.payloadSecret });

    assert.deepEqual((await landing()).home, {
      bannerImage: null,
      heroVariant: "full",
      sections: [{ key: "faq", variant: "hub" }],
    });
    const { home } = await landing(token);

    assert.deepEqual([home.heroVariant, home.sections, home.bannerImage?.id], [
      "compact",
      [{ key: "banner", variant: "split" }],
      bannerImage,
    ]);
    const oldToken = createPreviewToken({ now: Date.now() - 61 * 60_000, secret: cmsEnv.payloadSecret });

    for (const refused of [oldToken, "not-a-token", `${token}x`, ""]) {
      await assert.rejects(landing(refused), { code: "FORBIDDEN" });
    }
  });

  test("a page that was only saved as a draft stays the default page for visitors", async () => {
    await clear();
    await database.updateGlobal({
      context,
      data: { heroVariant: "compact", sections: sectionsWith([]) },
      draft: true,
      overrideAccess: true,
      slug,
    });
    const { home } = await landing();

    assert.equal(home.heroVariant, "full");
    assert.equal(home.sections.length, 7);
  });

  test("the preview of a page that was never saved is the default page", async () => {
    await clear();
    const { home } = await landing(createPreviewToken({ now: Date.now(), secret: cmsEnv.payloadSecret }));

    assert.deepEqual([home.heroVariant, home.sections.length, home.bannerImage], ["full", 7, null]);
  });
}
