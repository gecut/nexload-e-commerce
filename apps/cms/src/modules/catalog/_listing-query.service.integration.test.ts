import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { cmsOperations } from "@repo/contracts/cms";
import { createLocalReq } from "payload";

import type { CatalogHandlers } from "./product.types";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

type ListingInput = Parameters<CatalogHandlers["listStorefrontProducts"]>[0]["input"];

const context = { skipRevalidate: true, };
const NOW = new Date("2026-12-27T12:00:00.000Z");
const minutes = (count: number) => new Date(NOW.getTime() + count * 60_000);
const sale = (salePrice: number, from: number, until: number) => ({
  saleFrom: minutes(from).toISOString(),
  salePrice,
  saleUntil: minutes(until).toISOString(),
});

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { createListStorefrontProductsHandler } = await import("./_storefront-products.operations");
  const { readStorefrontFacets } = await import("./_storefront-facets.service");

  /** The shop list as an anonymous visitor gets it, without a search index. */
  async function list(input: Partial<ListingInput>, now = NOW) {
    const handler = createListStorefrontProductsHandler(() => null, () => now);

    const page = await handler({
      input: { brands: [], inStock: false, onSale: false, page: 1, pageSize: 12, sort: "newest", tags: [], ...input, },
      req: await createLocalReq({ context, }, database),
    } as never);

    // What the operation sends must fit its contract, or the storefront gets an error.
    return cmsOperations.catalog.listStorefrontProducts.output.parse(page);
  }

  const idsOf = async (input: Partial<ListingInput>, now?: Date) => (await list(input, now)).items.map(({ id }) => id);

  /** A shelf of its own: the test database is shared, so every test asks for its own brand. */
  async function shelf(title = "برند آزمایشی") {
    const brand = await database.create({
      collection: "brands",
      context,
      data: { slug: `fixture-${randomUUID()}`, slugLock: false, title, },
      overrideAccess: true,
    });
    let age = 0;

    return {
      brands: [brand.slug],
      /** Each product is one day newer than the one before it. */
      async add(input: Partial<Parameters<typeof createFixtureVariant>[1]> = {}): Promise<number> {
        age += 1;
        const { product } = await createFixtureVariant(database, {
          published: true,
          stockQuantity: 1,
          ...input,
          product: { brand: brand.id, createdAt: new Date(Date.UTC(2026, 0, age)).toISOString(), ...input.product, },
        });

        return typeof product === "number" ? product : product.id;
      },
    };
  }

  test("the brand filter lists the published products of the brands, the newest first, page by page", async () => {
    const first = await shelf();
    const second = await shelf();
    const a = await first.add();
    const b = await first.add();
    const c = await second.add();

    await first.add({ published: false, });

    assert.deepEqual(await idsOf({ brands: first.brands, }), [b, a]);
    assert.deepEqual(new Set(await idsOf({ brands: [...first.brands, ...second.brands], })), new Set([a, b, c]));
    assert.deepEqual(await idsOf({ brands: ["no-such-brand"], }), []);

    const { items, totalItems, totalPages, } = await list({ brands: first.brands, page: 2, pageSize: 1, });

    assert.deepEqual([items.map(({ id }) => id), totalItems, totalPages], [[a], 2, 2]);
    // The address of a page that does not exist still tells how many products there are.
    assert.deepEqual((await list({ brands: first.brands, page: 9, })).totalItems, 2);
  });

  test("price filter and price order follow the sale from its start to its end", async () => {
    const { add, brands } = await shelf();
    const plain = await add({ variant: { price: 90_000, }, });
    const onSale = await add({ variant: { price: 100_000, ...sale(70_000, 0, 60), }, });

    for (const [now, order, below80] of [
      [minutes(-1), [plain, onSale], []],
      [NOW, [onSale, plain], [onSale]],
      [minutes(59), [onSale, plain], [onSale]],
      [minutes(60), [plain, onSale], []]
    ] as const) {
      assert.deepEqual(await idsOf({ brands, sort: "price-asc", }, now), order);
      assert.deepEqual(await idsOf({ brands, sort: "price-desc", }, now), order.toReversed());
      assert.deepEqual(await idsOf({ brands, maximumPrice: 80_000, }, now), below80);
    }
    assert.deepEqual(await idsOf({ brands, minimumPrice: 80_000, }), [plain]);
  });

  test("one variant must fit both ends of the price range", async () => {
    const { add, brands } = await shelf();
    const id = await add({ variant: { price: 100_000, }, });

    await database.create({
      collection: "product-variants",
      context,
      data: { price: 500_000, product: id, sku: `FIXTURE-${randomUUID()}`, stockQuantity: 1, title: "گران", },
      overrideAccess: true,
    });

    assert.deepEqual(await idsOf({ brands, maximumPrice: 300_000, minimumPrice: 200_000, }), []);
    assert.deepEqual(await idsOf({ brands, maximumPrice: 500_000, minimumPrice: 200_000, }), [id]);
  });

  test("the stock filter wants stock, and the sale filter wants stock and a sale that runs now", async () => {
    const { add, brands } = await shelf();
    const soldOut = await add({ stockQuantity: 0, variant: { price: 100_000, ...sale(70_000, -10, 60), }, });
    const coming = await add({ variant: { price: 100_000, ...sale(70_000, 10, 60), }, });
    const running = await add({ variant: { price: 100_000, ...sale(70_000, -10, 60), }, });
    const steps = await add({ variant: { pricingTiers: [{ discountBasisPoints: 1_000, minimumQuantity: 5, }], }, });

    assert.deepEqual(await idsOf({ brands, }), [steps, running, coming, soldOut]);
    assert.deepEqual(await idsOf({ brands, inStock: true, }), [steps, running, coming]);
    assert.deepEqual(await idsOf({ brands, onSale: true, }), [running]);
    assert.deepEqual(await idsOf({ brands, onSale: true, }, minutes(10)), [running, coming]);
    assert.deepEqual(await idsOf({ brands, onSale: true, }, minutes(60)), []);
  });

  test("the best sellers come first, and equal ones by age", async () => {
    const { add, brands } = await shelf();
    const older = await add({ product: { salesScore: 3, }, });
    const best = await add({ product: { salesScore: 9, }, });
    const newer = await add({ product: { salesScore: 3, }, });

    assert.deepEqual(await idsOf({ brands, sort: "best-selling", }), [best, newer, older]);
  });

  test("every order finds the same products with a filter by price or stock as without one", async () => {
    const { add, brands } = await shelf();

    for (const [salesScore, price] of [[3, 100_000], [9, 90_000], [3, 90_000], [0, 120_000]] as const) {
      await add({ product: { salesScore, }, variant: { price, }, });
    }
    for (const sort of ["newest", "best-selling", "price-asc", "price-desc"] as const) {
      for (const page of [1, 2]) {
        const input = { brands, page, pageSize: 3, sort, };
        const plain = await list(input);

        assert.equal(plain.totalItems, 4);
        // Every product fits these filters, so only the form of the query differs.
        for (const filter of [{ minimumPrice: 0, }, { maximumPrice: 500_000, }, { inStock: true, }]) {
          const filtered = await list({ ...input, ...filter, });

          assert.deepEqual(
            [filtered.items.map(({ id }) => id), filtered.totalItems],
            [plain.items.map(({ id }) => id), plain.totalItems],
          );
        }
      }
    }
  });

  test("a product without a model that is for sale still stands in a list that asks for no price, and last by price", async () => {
    const { add, brands } = await shelf();
    const priced = await add();
    const without = await add();

    await database.update({
      collection: "product-variants",
      context,
      data: { active: false, },
      overrideAccess: true,
      where: { product: { equals: without, }, },
    });

    assert.deepEqual(await idsOf({ brands, }), [without, priced]);
    assert.deepEqual(await idsOf({ brands, sort: "price-asc", }), [priced, without]);
    assert.deepEqual(await idsOf({ brands, sort: "price-desc", }), [priced, without]);
  });

  test("a parent category lists the products of its children, and a hidden category lists nothing", async () => {
    const { add, brands } = await shelf();
    const id = await add();
    const [link] = (await database.find({
      collection: "product-categories",
      depth: 1,
      overrideAccess: true,
      where: { product: { equals: id, }, },
    })).docs;
    const child = link?.category;

    assert.ok(child && typeof child === "object");
    const parent = await database.create({
      collection: "categories",
      context,
      data: { slug: `parent-${randomUUID()}`, slugLock: false, title: "دسته بالاتر", },
      overrideAccess: true,
    });

    assert.deepEqual(await idsOf({ brands, category: parent.slug, }), []);
    await database.update({ collection: "categories", context, data: { parent: parent.id, }, id: child.id, overrideAccess: true, });
    assert.deepEqual(await idsOf({ brands, category: parent.slug, }), [id]);
    assert.deepEqual(await idsOf({ brands, category: child.slug, }), [id]);
    await database.update({ collection: "categories", context, data: { active: false, }, id: child.id, overrideAccess: true, });
    assert.deepEqual(await idsOf({ brands, category: parent.slug, }), []);
    assert.deepEqual(await idsOf({ brands, category: child.slug, }), []);
  });

  test("a product needs every asked tag, and an unknown tag finds nothing", async () => {
    const { add, brands } = await shelf();
    const both = await add();
    const one = await add();
    const slugs = [`tag-${randomUUID()}`, `tag-${randomUUID()}`] as const;

    for (const slug of slugs) {
      const tag = await database.create({
        collection: "tags",
        context,
        data: { group: "other", slug, slugLock: false, title: "برچسب", },
        overrideAccess: true,
      });

      for (const product of slug === slugs[0] ? [both, one] : [both]) {
        await database.create({ collection: "product-tags", context, data: { product, tag: tag.id, }, overrideAccess: true, });
      }
    }

    assert.deepEqual(await idsOf({ brands, tags: [slugs[0]], }), [one, both]);
    assert.deepEqual(await idsOf({ brands, tags: [...slugs, slugs[0]], }), [both]);
    assert.deepEqual(await idsOf({ brands, tags: [slugs[0], "no-such-tag"], }), []);
  });

  test("a word search matches a part of the name and takes wildcards literally", async () => {
    const { add, brands } = await shelf();
    const id = await add({ product: { title: "کلاه نقاب‌دار", }, });

    assert.deepEqual(await idsOf({ brands, query: "نقابدار كلاه", }), [id]);
    assert.deepEqual(await idsOf({ brands, query: "%", }), []);
    assert.deepEqual(await idsOf({ brands, query: "کل_ه", }), []);
  });

  test("a word search also matches the name of the brand, however it is typed", async () => {
    const snow = await shelf("بَرف‌ینو");
    const other = await shelf("کوه");
    const brands = [...snow.brands, ...other.brands];
    const hat = await snow.add({ product: { title: "کلاه نقاب‌دار", }, });
    const scarf = await snow.add({ product: { title: "شال", }, });

    await other.add({ product: { title: "شال", }, });

    // Without the half space and the vowel mark, and with the Arabic yeh.
    assert.deepEqual(await idsOf({ brands, query: "برفينو", }), [scarf, hat]);
    assert.deepEqual(await idsOf({ brands, query: "برف", }), [scarf, hat]);
    // One word names the brand, the other the product.
    assert.deepEqual(await idsOf({ brands, query: "شال برفینو", }), [scarf]);
    assert.deepEqual(await idsOf({ brands, query: "برف_نو", }), []);
  });

  test("a card carries its brand, its running sale and the end of it", async () => {
    const { add, brands } = await shelf();

    await add({ variant: { price: 100_000, ...sale(75_000, -10, 30), }, });
    const [card] = (await list({ brands, })).items;

    assert.deepEqual(card?.brand, { slug: brands[0], title: "برند آزمایشی", });
    assert.deepEqual([card.prices.minimumPrice, card.prices.basePrice, card.prices.discountPercent], [75_000, 100_000, 25]);
    assert.deepEqual([card.priceChange?.at, card.priceChange?.minimumPrice], [minutes(30).toISOString(), 100_000]);
  });

  test("the facets count the published products of a brand and use the price of now", async () => {
    const { add, brands } = await shelf();
    // A year of its own: whether any product of the shared database is on sale depends on the time.
    const now = new Date("2150-01-01T00:00:00.000Z");
    const facets = async (at: Date) => cmsOperations.catalog.listStorefrontFacets.output.parse(
      await readStorefrontFacets(await createLocalReq({ context, }, database), at),
    );

    await add();
    await add({
      variant: { price: 100_000, saleFrom: now.toISOString(), salePrice: 1, saleUntil: "2150-01-02T00:00:00.000Z", },
    });
    await add({ published: false, });
    const during = await facets(now);

    assert.deepEqual(during.brands.filter(({ slug }) => brands.includes(slug)), [
      { count: 2, slug: brands[0], title: "برند آزمایشی", }
    ]);
    assert.deepEqual([during.hasSale, during.priceRange?.minimumPrice], [true, 1]);
    const before = await facets(new Date(now.getTime() - 1));

    assert.equal(before.hasSale, false);
    assert.notEqual(before.priceRange?.minimumPrice, 1);
  });

  test("a brand without a published product is no facet", async () => {
    const { add, brands } = await shelf();

    await add({ published: false, });
    const { brands: offered } = await readStorefrontFacets(await createLocalReq({ context, }, database), NOW);

    assert.equal(offered.some(({ slug }) => brands.includes(slug)), false);
  });
}
