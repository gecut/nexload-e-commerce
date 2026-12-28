import { CACHE_TAGS } from "@repo/contracts/cache-tags";

/**
 * Pure tag rules for the revalidator hooks. Parameters are structural so the
 * generated Payload documents and partial test literals both fit.
 */

type Id = number | string;

type Relation = Id | { id: Id };

type SluggedDoc = { slug?: string | null };

type ProductDoc = SluggedDoc & { id: Id; status?: string | null };

type ProductRelatedDoc = { id?: Id; product: Relation };

function relationId(relation: Relation,): Id {
  return typeof relation === "object" ? relation.id : relation;
}

function slugTags(
  build: (slug: string) => string, doc: SluggedDoc, previousDoc?: SluggedDoc,
): string[] {
  const slugs = new Set([doc.slug, previousDoc?.slug,].filter((slug,): slug is string => Boolean(slug,),),);

  return [...slugs,].map(build,);
}

function productIdTags(product: Relation,): string[] {
  return [CACHE_TAGS.catalog, CACHE_TAGS.products, CACHE_TAGS.productById(relationId(product,),),];
}

export function productDocumentTags(doc: ProductDoc, previousDoc?: ProductDoc,): string[] {
  return [...productIdTags(doc.id,), ...slugTags(CACHE_TAGS.product, doc, previousDoc,),];
}

export function productRelationTags(doc: ProductRelatedDoc,): string[] {
  return productIdTags(doc.product,);
}

export function categoryTags(doc: SluggedDoc, previousDoc?: SluggedDoc,): string[] {
  return [CACHE_TAGS.catalog, CACHE_TAGS.categories, ...slugTags(CACHE_TAGS.category, doc, previousDoc,),];
}

export function tagCollectionTags(): string[] {
  return [CACHE_TAGS.catalog, CACHE_TAGS.tags,];
}

export function brandTags(): string[] {
  return [CACHE_TAGS.catalog, CACHE_TAGS.brands,];
}

/** The product page says whether the back-in-stock request is offered, and that follows the SMS switches. */
export function smsSettingsTags(): string[] {
  return [CACHE_TAGS.catalog,];
}

export function pageTags(doc: SluggedDoc, previousDoc?: SluggedDoc,): string[] {
  return [CACHE_TAGS.content, ...slugTags(CACHE_TAGS.page, doc, previousDoc,),];
}

export function articleTags(doc: SluggedDoc, previousDoc?: SluggedDoc,): string[] {
  return [CACHE_TAGS.content, CACHE_TAGS.articles, ...slugTags(CACHE_TAGS.article, doc, previousDoc,),];
}

export function articleCategoryTags(): string[] {
  return [CACHE_TAGS.content, CACHE_TAGS.articles,];
}

export function faqTags(): string[] {
  return [CACHE_TAGS.content, CACHE_TAGS.faqs,];
}

export function navigationTags(): string[] {
  return [CACHE_TAGS.content, CACHE_TAGS.navigation,];
}

export function contactChannelsTags(): string[] {
  return [CACHE_TAGS.content, CACHE_TAGS.contactChannels,];
}

export function storeSettingsTags(): string[] {
  return [CACHE_TAGS.catalog, CACHE_TAGS.content, CACHE_TAGS.storeSettings,];
}

export function reviewTags(doc: ProductRelatedDoc,): string[] {
  const productId = relationId(doc.product,);

  // The rating aggregate is on every product card, and list and landing cards carry only `products`.
  return [CACHE_TAGS.reviews(productId,), CACHE_TAGS.productById(productId,), CACHE_TAGS.products,];
}

export function shippingMethodTags(): string[] {
  return [CACHE_TAGS.shippingMethods,];
}

export function globalTags(slug: string,): string[] {
  return [CACHE_TAGS.content, CACHE_TAGS.global(slug,),];
}

export function customOrderCatalogTags(): string[] {
  return [CACHE_TAGS.customOrderCatalog,];
}
