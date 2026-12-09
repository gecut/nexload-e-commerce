import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { z } from "zod";

import { seedCategoryKeys } from "./category-tree";

const galleryItemSchema = z.object({
  alt: z.string().min(1),
  src: z.string().startsWith("/"),
});

const pricingTierSchema = z.object({
  minQuantity: z.number().int().positive(),
  unitPrice: z.number().int().nonnegative(),
});

const productSchema = z.object({
  audience: z.array(z.string()),
  badges: z.array(z.string()),
  basePrice: z.number().int().nonnegative(),
  category: z.string().min(1),
  colors: z.array(z.string()).min(1),
  compareAtPrice: z.number().int().positive().optional(),
  customizable: z.boolean(),
  customizationMethods: z.array(z.string()),
  description: z.array(z.string().min(1)).min(1),
  disabledOptions: z.array(z.string()),
  gallery: z.array(galleryItemSchema).min(1),
  id: z.string().min(1),
  materials: z.array(z.string()),
  minimumOrderQuantity: z.number().int().positive(),
  productionLeadTimeDays: z.array(z.number().int().positive()).default([]),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative(),
  seasons: z.array(z.string()),
  shortDescription: z.string().min(1),
  sizes: z.array(z.union([z.string(), z.number()])),
  sku: z.string().min(1),
  slug: z.string().min(1),
  stock: z.number().int().nonnegative(),
  subcategory: z.string().min(1),
  tags: z.array(z.string()),
  title: z.string().min(1),
  wholesaleTiers: z.array(pricingTierSchema),
});

const paragraphBlockSchema = z.object({
  text: z.string().min(1),
  type: z.literal("paragraph"),
});

const headingBlockSchema = z.object({
  level: z.number().int().min(2).max(4),
  text: z.string().min(1),
  type: z.literal("heading"),
});

const checklistBlockSchema = z.object({
  items: z.array(z.string().min(1)).min(1),
  title: z.string().min(1).optional(),
  type: z.literal("checklist"),
});

const calloutBlockSchema = z.object({
  text: z.string().min(1),
  title: z.string().min(1).optional(),
  type: z.literal("callout"),
});

const imageBlockSchema = z.object({
  alt: z.string().min(1),
  caption: z.string().min(1).optional(),
  height: z.number().int().positive(),
  src: z.string().startsWith("/"),
  type: z.literal("image"),
  width: z.number().int().positive(),
});

const quoteBlockSchema = z.object({
  attribution: z.string().min(1).optional(),
  text: z.string().min(1),
  type: z.literal("quote"),
});

const blogPostSchema = z.object({
  author: z.string().min(1),
  blocks: z.array(z.discriminatedUnion("type", [
    paragraphBlockSchema,
    headingBlockSchema,
    checklistBlockSchema,
    calloutBlockSchema,
    imageBlockSchema,
    quoteBlockSchema,
  ])).min(1),
  category: z.string().min(1),
  cover: z.object({
    alt: z.string().min(1),
    height: z.number().int().positive(),
    src: z.string().startsWith("/"),
    width: z.number().int().positive(),
  }),
  excerpt: z.string().min(1),
  id: z.string().min(1),
  isFeatured: z.boolean(),
  relatedProductSlugs: z.array(z.string()),
  slug: z.string().min(1),
  title: z.string().min(1),
});

const productSourceSchema = z.object({ products: z.array(productSchema).min(1), });
const blogSourceSchema = z.object({ posts: z.array(blogPostSchema).min(1), }).passthrough();

export type SourceBlogBlock = z.infer<typeof blogPostSchema>["blocks"][number];
export type SourceBlogPost = z.infer<typeof blogPostSchema>;
export type SourceProduct = z.infer<typeof productSchema>;

async function readJson(url: URL): Promise<unknown> {
  return JSON.parse(await readFile(url, "utf8")) as unknown;
}

export async function loadSourceData() {
  const [products, blog] = await Promise.all([
    readJson(new URL("./data/products.json", import.meta.url)),
    readJson(new URL("./data/blog.json", import.meta.url)),
  ]);

  return {
    posts: blogSourceSchema.parse(blog).posts,
    // A product the category tree does not file (a four-season bag, not a hat) cannot be
    // published, so neither seed creates it.
    products: productSourceSchema.parse(products).products
      .filter((product) => seedCategoryKeys(product).length > 0),
  };
}

export function seedAssetPath(publicPath: string): string {
  const relativePath = publicPath.replace(/^\/+/, "");

  if (relativePath.includes("..")) {
    throw new Error(`Unsafe seed asset path: ${publicPath}`);
  }

  return fileURLToPath(new URL(`./assets/${relativePath}`, import.meta.url));
}

/**
 * The upload name of a seed asset. Payload reads a trailing `-N` as its own duplicate counter and
 * rewrites it, so `x-1.jpg` could come back as `x-24.webp` and be mistaken for `x-2`; a trailing
 * number therefore gets an underscore (`x_1.jpg`), which Payload leaves alone.
 */
export function seedAssetFilename(publicPath: string): string {
  const name = `seed-${publicPath.replace(/^\/+images\//u, "").replaceAll("/", "-")}`;

  return name.replace(/-(\d+)(\.[^.]+)$/u, "_$1$2");
}

/**
 * Whether a stored media filename is the upload of a seed asset. Payload converts the image to
 * WebP and, when the name is already taken on disk, appends `-N`, so `seed-a_1.jpg` can be stored
 * as `seed-a_1-3.webp`; an exact filename match would upload the asset again on every run.
 */
export function isSeedAssetUpload(storedFilename: string, seedFilename: string): boolean {
  const stem = seedFilename.replace(/\.[^.]+$/u, "").replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

  return new RegExp(`^${stem}(?:-\\d+)?\\.[a-z0-9]+$`, "iu").test(storedFilename);
}

export function sourceAssetPaths(
  products: SourceProduct[],
  posts: SourceBlogPost[],
): Map<string, string> {
  const assets = new Map<string, string>();

  for (const product of products) {
    for (const image of product.gallery) assets.set(image.src, image.alt);
  }
  for (const post of posts) {
    assets.set(post.cover.src, post.cover.alt);
    for (const block of post.blocks) {
      if (block.type === "image") assets.set(block.src, block.alt);
    }
  }

  return assets;
}
