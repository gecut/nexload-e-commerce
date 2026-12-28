import type { BuildFormStateArgs, Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { buildFormState } from "@payloadcms/ui/utilities/buildFormState";
import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";
import { createLocalReq, handleEndpoints, initTransaction, killTransaction, ValidationError } from "payload";

import { createFixtureStaff, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const slug = "home-page";
  const { default: config } = await import("@/payload.config");

  /** The page has one row and its versions, so every case starts as a shop that never saved the page. */
  const clear = async () => {
    await database.db.deleteVersions({ globalSlug: slug, where: {} } as never);
    await database.db.drizzle.execute(sql`DELETE FROM home_page`);
  };

  const madeMedia: number[] = [];
  /** A photo of this size. The rule reads the stored numbers, so the row needs no file. */
  const createPhoto = async (size: { height?: number; width?: number }) => {
    const photo = await database.db.create({
      collection: "media",
      data: { alt: "تصویر آزمایشی", filename: `fixture-${randomUUID()}.webp`, mimeType: "image/webp", ...size },
    });

    madeMedia.push(Number(photo.id));

    return Number(photo.id);
  };

  const saveDraft = (heroVariant: "compact" | "full") => (
    database.updateGlobal({ context, data: { heroVariant }, draft: true, overrideAccess: true, slug })
  );
  const publish = (heroVariant: "compact" | "full") => (
    database.updateGlobal({ context, data: { _status: "published", heroVariant }, overrideAccess: true, slug })
  );
  const readAsVisitor = () => database.findGlobal({ draft: true, overrideAccess: false, slug });
  const get = async (path: string) => {
    const response = await handleEndpoints({ config, request: new Request(`http://localhost:3000/api/globals/${path}`) });

    return { body: await response.json() as Record<string, unknown>, status: response.status };
  };

  after(async () => {
    await clear();
    await database.db.deleteMany({ collection: "media", where: { id: { in: madeMedia } } });
  });

  test("a visitor who asks for the draft gets nothing while the page was never published", async () => {
    await clear();
    await saveDraft("compact");

    assert.deepEqual(await readAsVisitor(), {});
    assert.deepEqual(await get(`${slug}?draft=true`), { body: {}, status: 200 });
  });

  test("a visitor who asks for the draft gets the published page while a newer draft waits", async () => {
    await clear();
    await publish("full");
    await saveDraft("compact");

    const local = await readAsVisitor();
    const rest = await get(`${slug}?draft=true`);

    assert.deepEqual([local._status, local.heroVariant], ["published", "full"]);
    assert.deepEqual([rest.status, rest.body._status, rest.body.heroVariant], [200, "published", "full"]);
  });

  test("staff get the newer draft", async () => {
    await clear();
    await publish("full");
    await saveDraft("compact");
    const staff = await createFixtureStaff(database, "employee");
    const req = await createLocalReq({ user: { ...staff, collection: "staff" } }, database);
    const page = await database.findGlobal({ draft: true, overrideAccess: false, req, slug });

    assert.deepEqual([page._status, page.heroVariant], ["draft", "compact"]);
    await database.delete({ collection: "staff", context, id: staff.id, overrideAccess: true });
  });

  test("the versions of the page are only for staff", async () => {
    await clear();
    await publish("full");

    await assert.rejects(database.findGlobalVersions({ overrideAccess: false, slug }), { status: 403 });
    assert.equal((await get(`${slug}/versions`)).status, 403);
  });

  const sections = defaultHomeSections.map((section) => ({ ...section }));
  const saves = {
    "a draft": { draft: true },
    "an automatic save": { autosave: true, draft: true },
    "a publish": {},
  } as const;

  /** The path and the sentence of the refusal, or null when the page was saved. */
  const refusalOf = async (kind: keyof typeof saves, data: Record<string, unknown>) => {
    const _status = kind === "a publish" ? "published" : "draft";

    try {
      await database.updateGlobal({ context, data: { _status, ...data }, overrideAccess: true, slug, ...saves[kind] });

      return null;
    } catch (error) {
      assert.ok(error instanceof ValidationError);

      return error.data.errors.map(({ message, path }) => ({ message, path }));
    }
  };

  for (const kind of Object.keys(saves) as (keyof typeof saves)[]) {
    test(`${kind} needs every section exactly once`, async () => {
      await clear();
      const [first, ...rest] = sections;

      assert.ok(first);
      assert.deepEqual(await refusalOf(kind, { sections: rest }), [{
        message: "این بخش‌ها در فهرست نیستند: «درباره ما». به‌جای برداشتن یک بخش، آن را پنهان کنید.",
        path: "sections",
      }]);
      assert.deepEqual(await refusalOf(kind, { sections: [...sections, first] }), [{
        message: "بخش «درباره ما» دو بار آمده است. هر بخش فقط یک بار در صفحه اصلی می‌آید.",
        path: "sections",
      }]);
      assert.deepEqual(await refusalOf(kind, { sections: [{ ...first, variant: "grid" }, ...rest] }), [{
        message: "شکل یا نمایش بخش «درباره ما» درست نیست. دوباره انتخاب کنید.",
        path: "sections",
      }]);
      assert.equal(await refusalOf(kind, { sections: sections.toReversed() }), null);
    });

    test(`${kind} refuses a banner photo of the wrong size and names both sizes`, async () => {
      await clear();
      const portrait = await createPhoto({ height: 1200, width: 900 });

      assert.deepEqual(await refusalOf(kind, { bannerImage: portrait }), [{
        message: "اندازه این تصویر ۹۰۰ در ۱۲۰۰ است و برای بنر مناسب نیست. تصویری با اندازه ۱۹۲۰ در ۱۰۸۰ انتخاب کنید.",
        path: "bannerImage",
      }]);
      assert.equal(await refusalOf(kind, { bannerImage: await createPhoto({ height: 1080, width: 1920 }) }), null);
      assert.equal(await refusalOf(kind, { bannerImage: null }), null);
    });
  }

  test("a photo without a known size is refused", async () => {
    await clear();

    assert.deepEqual(await refusalOf("a draft", { bannerImage: await createPhoto({}) }), [{
      message: "اندازه این تصویر معلوم نیست. تصویر دیگری انتخاب کنید.",
      path: "bannerImage",
    }]);
  });

  test("the banner photo is read in the transaction of the save", async () => {
    await clear();
    const req = await createLocalReq({ context }, database);
    const transactionID = await initTransaction(req);

    assert.ok(transactionID);
    try {
      const photo = await database.db.create({
        collection: "media",
        data: { alt: "تصویر", filename: `fixture-${randomUUID()}.webp`, height: 1080, mimeType: "image/webp", width: 1920 },
        req,
      });
      const page = await database.updateGlobal({ data: { bannerImage: Number(photo.id) }, depth: 0, draft: true, req, slug });

      assert.equal(page.bannerImage, photo.id);
    } finally {
      await killTransaction(req);
    }
  });

  const staffReq = () => createLocalReq({ context, user: fixtureStaffUser("employee") as unknown as NonNullable<PayloadRequest["user"]> }, database);

  test("staff get a list that an older version of the shop stored in its whole form, and can save it", async () => {
    await clear();
    const [first, second, third] = sections;

    assert.ok(first && second && third);
    // Past the rule, as a page looks after a deploy that brought more sections.
    await database.db.createGlobal({
      data: { _status: "published", heroVariant: "full", sections: [{ ...third, id: randomUUID(), visible: false }, { ...second, id: randomUUID() }] },
      slug,
    });
    const req = await staffReq();
    const page = await database.findGlobal({ overrideAccess: false, req, slug });

    assert.deepEqual(
      page.sections?.map(({ key, visible }) => [key, visible]),
      [[third.key, false], [second.key, true], [first.key, true], ...sections.slice(3).map(({ key, visible }) => [key, visible])],
    );
    await database.updateGlobal({ data: { heroVariant: "compact" }, draft: true, overrideAccess: false, req, slug });
    // The site repairs its own copy and logs it, so the stored list stays as it is for everyone else.
    assert.equal((await readAsVisitor()).sections?.length, 2);
  });

  test("the form marks a wrong photo and a missing section after each change, as the panel sends it", async () => {
    await clear();
    const req = await staffReq();
    const formOf = async (sent: Pick<BuildFormStateArgs, "data" | "formState">) => (await buildFormState({
      docPermissions: { fields: true, read: true, update: true },
      docPreferences: { fields: {} },
      globalSlug: slug,
      mockRSCs: true,
      operation: "update",
      renderAllFields: false,
      req,
      schemaPath: slug,
      skipValidation: false,
      ...sent,
    })).state;
    /** Opens the form with this page and sends its fields back, which is what every change does. */
    const changed = async (data: Record<string, unknown>) => (
      formOf({ formState: await formOf({ data: { heroVariant: "full", sections, ...data } }) })
    );
    // A field without a fault has no mark.
    const good = await changed({ bannerImage: await createPhoto({ height: 720, width: 1280 }) });

    assert.deepEqual([good.sections?.valid ?? true, good.bannerImage?.valid ?? true], [true, true]);
    const wrongPhoto = await changed({ bannerImage: await createPhoto({ height: 720, width: 1080 }) });

    assert.deepEqual([wrongPhoto.sections?.valid ?? true, wrongPhoto.bannerImage?.valid, wrongPhoto.bannerImage?.errorMessage], [
      true,
      false,
      "اندازه این تصویر ۱۰۸۰ در ۷۲۰ است و برای بنر مناسب نیست. تصویری با اندازه ۱۹۲۰ در ۱۰۸۰ انتخاب کنید.",
    ]);
    assert.equal((await changed({ sections: sections.slice(1) })).sections?.valid, false);
  });
}
