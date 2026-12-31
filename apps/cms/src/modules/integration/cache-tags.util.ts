import { CACHE_TAGS } from "@repo/contracts/cache-tags";

/**
 * Which cache tags a change sends, for the hooks and the jobs. The tags of a change are the pages that show it, and no
 * more. Parameters are structural so the generated Payload documents and partial test literals both fit.
 *
 * The rules of products and variants decide themselves what a visitor can see, so their hooks call every document
 * public. Otherwise the SDK would hide the new document of an unpublished product from the rule, and the old one alone
 * looks like a change of nothing.
 */

type Id = number | string;

type Relation = Id | { id: Id };

type SluggedDoc = { slug?: string | null };

type ProductDoc = SluggedDoc & { brand?: null | Relation; createdAt?: string; id: Id; status?: string | null };

type ProductRelatedDoc = { product?: null | Relation };

type PricingTier = { discountBasisPoints: number; id?: null | string; minimumQuantity: number };

type VariantDoc = ProductRelatedDoc & {
  active?: boolean | null;
  price?: null | number;
  pricingTiers?: null | PricingTier[];
  saleFrom?: null | string;
  salePrice?: null | number;
  saleUntil?: null | string;
  stockQuantity?: null | number;
};

function relationId(relation: Relation,): Id {
  return typeof relation === "object" ? relation.id : relation;
}

function slugTags(
  build: (slug: string) => string, doc: SluggedDoc, previousDoc?: SluggedDoc,
): string[] {
  const slugs = new Set([doc.slug, previousDoc?.slug,].filter((slug,): slug is string => Boolean(slug,),),);

  return [...slugs,].map(build,);
}

/** The products a row belongs to now and belonged to before. */
function productIdsOf(...docs: (ProductRelatedDoc | undefined)[]): Id[] {
  return [...new Set(docs.flatMap((doc,) => (doc?.product == null ? [] : [relationId(doc.product,)]),),),];
}

/** The page of a product and its card on every list. */
function shownProductTags(productId: Id,): string[] {
  return [CACHE_TAGS.productById(productId,), CACHE_TAGS.productCard(productId,),];
}

/** What decides whether a list holds a product, and where: the conditions and the order of `findListedProducts`. */
function listPlace({ brand, createdAt, slug, status, }: ProductDoc,): string {
  return JSON.stringify([brand == null ? null : relationId(brand,), createdAt, slug, status === "published",],);
}

export function productDocumentTags(doc: ProductDoc, previousDoc?: ProductDoc,): string[] {
  if (doc.status !== "published" && previousDoc?.status !== "published") return [];
  const isPlaceKept = previousDoc !== undefined && listPlace(doc,) === listPlace(previousDoc,);

  return [
    ...shownProductTags(doc.id,),
    ...slugTags(CACHE_TAGS.product, doc, previousDoc,),
    // The facets count the published products of a brand and span their prices.
    ...(isPlaceKept ? [] : [CACHE_TAGS.products, CACHE_TAGS.productPrices, CACHE_TAGS.productStock,]),
  ];
}

/** The page of a product that staff took off the shop: it must not be shown once more, unlike a page with an old text. */
export function withdrawnProductTags(doc: ProductDoc, previousDoc?: ProductDoc,): string[] {
  if (doc.status === "published" || previousDoc?.status !== "published") return [];

  return [CACHE_TAGS.productById(doc.id,), ...slugTags(CACHE_TAGS.product, doc, previousDoc,),];
}

function isActive(doc: undefined | VariantDoc,): boolean {
  return doc !== undefined && doc.active !== false;
}

/** All that the price of a variant comes from, for one piece and for many. */
function priceKey({ price, pricingTiers, saleFrom, salePrice, saleUntil, }: VariantDoc,): string {
  const tiers = (pricingTiers ?? []).map((tier,) => [tier.minimumQuantity, tier.discountBasisPoints,],);

  return JSON.stringify([price ?? null, salePrice ?? null, saleFrom ?? null, saleUntil ?? null, tiers,],);
}

export function variantTags(doc: VariantDoc, previousDoc?: VariantDoc,): string[] {
  if (!isActive(doc,) && !isActive(previousDoc,)) return [];
  const productIds = productIdsOf(doc, previousDoc,);
  const shown = productIds.flatMap(shownProductTags,);

  // A variant that came, went or moved to another product: there is no earlier state to compare with.
  if (previousDoc === undefined || productIds.length > 1) {
    return [...shown, CACHE_TAGS.productPrices, CACHE_TAGS.productStock, CACHE_TAGS.products,];
  }
  const isSwitched = isActive(doc,) !== isActive(previousDoc,);
  const isPriceChanged = isSwitched || priceKey(doc,) !== priceKey(previousDoc,);
  const isStockChanged = isSwitched || crossesZero(previousDoc.stockQuantity ?? 0, doc.stockQuantity ?? 0,);

  return [
    ...shown,
    ...(isPriceChanged ? [CACHE_TAGS.productPrices,] : []),
    ...(isStockChanged ? [CACHE_TAGS.productStock,] : []),
  ];
}

export function productMediaTags(doc: ProductRelatedDoc, previousDoc?: ProductRelatedDoc,): string[] {
  return productIdsOf(doc, previousDoc,).flatMap(shownProductTags,);
}

/** A link of a product to a category or a tag. The page shows both; a card shows neither. */
export function productLinkTags(doc: ProductRelatedDoc, previousDoc?: ProductRelatedDoc,): string[] {
  return [...productIdsOf(doc, previousDoc,).map(CACHE_TAGS.productById,), CACHE_TAGS.products,];
}

function crossesZero(before: number, after: number,): boolean {
  return (before > 0) !== (after > 0);
}

/** An order or its return changed the stock of a variant. The page shows the number, a list only whether there is any. */
export function stockChangeTags(
  { before, productId, quantity, }: { before: number; productId: number; quantity: number },
): string[] {
  return crossesZero(before, quantity,)
    ? [...shownProductTags(productId,), CACHE_TAGS.productStock,]
    : [CACHE_TAGS.productById(productId,),];
}

/**
 * Up to this many products, a sale that starts or ends clears them one by one: 201 tags, five messages of the SDK. A sale
 * of more is a change of the whole shop. The tags of the lists alone would then not do: a product page carries none.
 */
const MAXIMUM_SALE_PRODUCTS = 100;

export function saleBoundaryTags(productIds: number[],): string[] {
  if (productIds.length > MAXIMUM_SALE_PRODUCTS) return [CACHE_TAGS.storefront,];

  return [CACHE_TAGS.productPrices, ...productIds.flatMap(shownProductTags,),];
}

export function salesScoreTags(): string[] {
  return [CACHE_TAGS.productSales,];
}

export function reviewTags(doc: ProductRelatedDoc,): string[] {
  return productIdsOf(doc,).flatMap((id,) => [CACHE_TAGS.reviews(id,), ...shownProductTags(id,),],);
}

export function categoryTags(): string[] {
  return [CACHE_TAGS.categories,];
}

export function tagCollectionTags(): string[] {
  return [CACHE_TAGS.tags,];
}

export function brandTags(): string[] {
  return [CACHE_TAGS.brands,];
}

/** The product page says whether the back-in-stock request is offered, and that follows the SMS switches. */
export function smsSettingsTags(): string[] {
  return [CACHE_TAGS.smsSettings,];
}

export function pageTags(doc: SluggedDoc, previousDoc?: SluggedDoc,): string[] {
  return slugTags(CACHE_TAGS.page, doc, previousDoc,);
}

export function articleTags(doc: SluggedDoc, previousDoc?: SluggedDoc,): string[] {
  return [CACHE_TAGS.articles, ...slugTags(CACHE_TAGS.article, doc, previousDoc,),];
}

export function articleCategoryTags(): string[] {
  return [CACHE_TAGS.articleCategories,];
}

export function faqTags(): string[] {
  return [CACHE_TAGS.faqs,];
}

export function navigationTags(): string[] {
  return [CACHE_TAGS.navigation,];
}

export function contactChannelsTags(): string[] {
  return [CACHE_TAGS.contactChannels,];
}

export function storeSettingsTags(): string[] {
  return [CACHE_TAGS.storeSettings,];
}

export function globalTags(slug: string,): string[] {
  return [CACHE_TAGS.global(slug,),];
}
