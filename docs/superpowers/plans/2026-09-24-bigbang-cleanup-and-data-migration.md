# Big Bang Cleanup & Kolahat Data Migration Implementation Plan

> **Superseded:** See [2026-12-03-nexload-ecosystem-bigbang.md](./2026-12-03-nexload-ecosystem-bigbang.md) for current task status and follow-up work.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Execute a comprehensive "Big Bang" architectural reset: standardize the CMS image pipeline with Sharp WebP conversions and responsive size contracts, flush legacy migrations into a clean single baseline, implement an ETL scraper/importer for `kolahat.com` data, and execute a deterministic, high-quality seed script with real catalog assets.

**Architecture:**
- **Image Pipeline:** Payload CMS upload configuration with `sharp` enforces a 1920px max cap, WebP conversion, and three standard variants (`thumbnail`: 160px, `card`: 640px, `large`: 1280px). Projections expose `thumbnailUrl`, `cardUrl`, and `largeUrl`. Storefront serves images via `<Image unoptimized />` over Nginx CDN.
- **Clean DB Baseline:** Drop dirty PostgreSQL schema, eliminate fragmented migrations in `apps/cms/src/migrations/`, and generate a single unified baseline migration via Payload Drizzle.
- **Kolahat ETL Importer:** Standalone TypeScript script hitting open WooCommerce Store API (`/wp-json/wc/store/v1/products`) and WordPress REST API (`/wp-json/wp/v2/posts`) on `kolahat.com`. Selects 50-100 diverse products across 4 canonical parent categories and all 29 blog posts, downloads optimized WebP assets into `seed/assets`, and writes type-safe `products.json` and `blog.json`.
- **Deterministic Seed:** Revised seed scripts load structured data, verify entity relations, and guarantee 100% collection coverage under 15 seconds offline.

**Tech Stack:** Payload CMS v3, Next.js 16 (App Router), Sharp 0.35, PostgreSQL, Drizzle ORM, Zod, TypeScript, Turborepo.

**Spec:** Alignment decisions from `/nexload-cto-review` and `/grill-me` (dated 2026-09-24).

## Global Constraints

- Preserve boundary invariants: no cross-app imports (`apps/*` -> `apps/*`).
- Maintain Iranian Rial (IRR) minor-unit currency rules internally in database/contracts (`canonicalMoney`).
- Keep local seed runtime under 20 seconds; all seed assets must reside locally in `seed/assets/images`.
- Images delivered from CDN must never invoke Next.js runtime image optimizer (`unoptimized: true`).
- Codebase must pass `pnpm check-types` and `pnpm check-workspace-boundaries` at the end of every phase.

## Review Focus

1. **Large/Unbounded Uploads:** Ensure `resizeOptions` and `formatOptions` in Payload prevent saving huge raw JPEG/PNG originals on disk.
2. **Missing Variant URLs in API:** Ensure `toMedia` never crashes when an image size was skipped or is null, cleanly falling back to main URL.
3. **Currency Conversion in ETL:** Ensure Toman amounts from WooCommerce are properly converted to IRR minor units according to project money rules.
4. **Persian Slug Collisions:** Ensure imported products and categories with duplicate or special character slugs are normalized cleanly with `canonicalSlug`.
5. **Payload Seed Coverage:** Ensure all required collections have at least 1 document to pass `verifySeedCoverage()`.

---

## Phase 1: Unified Image Pipeline & Standards Documentation

### Task 1: Enhance Payload CMS Media Collection Upload Pipeline

**Files:**
- Modify: `apps/cms/src/modules/catalog/media.collection.ts`

**Interfaces:**
- Consumes: `CollectionConfig` from `payload`, `mediaEntity` from `@repo/schema/catalog/media`.
- Produces: Enhanced `Media` collection with WebP conversion, 1920px max cap, and sizes: `thumbnail` (160px), `card` (640px), `large` (1280px).

- [ ] **Step 1: Update `apps/cms/src/modules/catalog/media.collection.ts` with comprehensive upload settings**

```ts
import { mediaEntity } from "@repo/schema/catalog/media";

import { publicRead, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    create: staffOnly,
    delete: async ({ id, req }) => {
      if (!id || !staffOnly({ id, req })) return false;
      const [productReferences, categoryReferences] = await Promise.all([
        req.payload.count({
          collection: "product-media",
          overrideAccess: true,
          req,
          where: { media: { equals: id } },
        }),
        req.payload.count({
          collection: "categories",
          overrideAccess: true,
          req,
          where: { image: { equals: id } },
        }),
      ]);
      return productReferences.totalDocs === 0 && categoryReferences.totalDocs === 0;
    },
    read: publicRead,
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["filename", "alt", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["filename", "alt"],
    useAsTitle: "filename",
  },
  labels: { plural: "رسانه‌ها", singular: "رسانه" },
  fields: mediaEntity.payload.all(),
  upload: {
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    formatOptions: {
      format: "webp",
      options: { quality: 82 },
    },
    resizeOptions: {
      width: 1920,
      height: 1920,
      fit: "inside",
      withoutEnlargement: true,
    },
    imageSizes: [
      {
        name: "thumbnail",
        width: 160,
        height: 160,
        fit: "cover",
        formatOptions: { format: "webp", options: { quality: 80 } },
      },
      {
        name: "card",
        width: 640,
        height: 640,
        fit: "inside",
        withoutEnlargement: true,
        formatOptions: { format: "webp", options: { quality: 80 } },
      },
      {
        name: "large",
        width: 1280,
        height: 1280,
        fit: "inside",
        withoutEnlargement: true,
        formatOptions: { format: "webp", options: { quality: 82 } },
      },
    ],
  },
};
```

- [ ] **Step 2: Verify type check in CMS package**

Run: `pnpm --filter cms check-types`
Expected: PASS

---

### Task 2: Extend Media Contracts & Operations Projections

**Files:**
- Modify: `packages/contracts/src/cms/index.ts:77-87`
- Modify: `apps/cms/src/modules/catalog/catalog.operations.ts:24-34`
- Modify: `apps/cms/src/modules/content/content.operations.ts:31-45`

**Interfaces:**
- Consumes: Payload `Media` type with `sizes` record.
- Produces: `mediaProjectionSchema` with optional `thumbnailUrl`, `cardUrl`, and `largeUrl`.

- [ ] **Step 1: Update `packages/contracts/src/cms/index.ts` to include variant URLs**

In `packages/contracts/src/cms/index.ts`:
```ts
export const mediaProjectionSchema = z.object({
  alt: mediaEntity.fields.alt.schema,
  height: z.number().int().positive().nullable(),
  id: mediaEntity.idSchema,
  url: z.url(),
  width: z.number().int().positive().nullable(),
  thumbnailUrl: z.url().nullable().optional(),
  cardUrl: z.url().nullable().optional(),
  largeUrl: z.url().nullable().optional(),
});
```

- [ ] **Step 2: Update `toMedia` in `apps/cms/src/modules/catalog/catalog.operations.ts`**

```ts
function toMedia(media: Media | number | null | undefined, requestURL?: string) {
  if (!media || typeof media === "number" || !media.url) return null;
  if (!requestURL) throw new TypeError("CMS operation request URL is unavailable.");
  return {
    alt: media.alt,
    cardUrl: media.sizes?.card?.url ? new URL(media.sizes.card.url, requestURL).toString() : null,
    height: media.height ?? null,
    id: media.id,
    largeUrl: media.sizes?.large?.url ? new URL(media.sizes.large.url, requestURL).toString() : null,
    thumbnailUrl: media.sizes?.thumbnail?.url ? new URL(media.sizes.thumbnail.url, requestURL).toString() : null,
    url: new URL(media.url, requestURL).toString(),
    width: media.width ?? null,
  };
}
```

- [ ] **Step 3: Update `articleMediaProjection` in `apps/cms/src/modules/content/content.operations.ts`**

```ts
function articleMediaProjection(
  media: Media | number | null | undefined,
  requestURL: string,
) {
  if (!media || typeof media === "number" || !media.url) return null;
  return {
    alt: media.alt,
    cardUrl: media.sizes?.card?.url ? new URL(media.sizes.card.url, requestURL).toString() : null,
    height: media.height ?? null,
    id: media.id,
    largeUrl: media.sizes?.large?.url ? new URL(media.sizes.large.url, requestURL).toString() : null,
    thumbnailUrl: media.sizes?.thumbnail?.url ? new URL(media.sizes.thumbnail.url, requestURL).toString() : null,
    url: new URL(media.url, requestURL).toString(),
    width: media.width ?? null,
  };
}
```

- [ ] **Step 4: Verify type check across repository**

Run: `pnpm check-types`
Expected: PASS

---

### Task 3: Author Guidelines Document & Shared Image Component

**Files:**
- Create: `docs/architecture/IMAGE-GUIDELINES.md`
- Create: `apps/web/src/shared/ui/cdn-image.tsx`

- [ ] **Step 1: Create `apps/web/src/shared/ui/cdn-image.tsx`**

```tsx
import Image, { type ImageProps } from "next/image";

export interface CdnImageProps extends Omit<ImageProps, "unoptimized"> {
  fallbackSrc?: string;
}

export function CdnImage({ alt, className, src, ...props }: CdnImageProps) {
  if (!src) return null;
  return (
    <Image
      alt={alt}
      className={className}
      src={src}
      unoptimized
      {...props}
    />
  );
}
```

- [ ] **Step 2: Create comprehensive `docs/architecture/IMAGE-GUIDELINES.md`**

Documenting:
1. Why images are served `unoptimized` in Next.js (Nginx CDN handles caching and high-speed delivery with `sendfile`).
2. Sizing standards:
   - `thumbnail` (160px): Mini cards, checkout item rows, notifications, cart drawer.
   - `card` (640px): Catalog grid, category cards, portfolio cards, article teasers.
   - `large` (1280px): Product detail hero gallery, blog post headers, full-width banners.
   - `original` (max 1920px WebP): High-res fallback and lightbox zoom.
3. Guidelines for future AI agents: Always use `<CdnImage />` or `<Image ... unoptimized />` when referencing uploaded media from CMS.

- [ ] **Step 3: Phase 1 Verification Gate**

Run: `pnpm check-types && pnpm check-workspace-boundaries`
Expected: PASS with 0 errors.

---

## Phase 2: Database & Migration Reset (Clean Baseline)

### Task 4: Reset Local PostgreSQL Database & Purge Legacy Migrations

**Files:**
- Delete: `apps/cms/src/migrations/20260830_104106_commerce_baseline.ts`
- Delete: `apps/cms/src/migrations/20260830_104106_commerce_baseline.json`
- Delete: `apps/cms/src/migrations/20260831_165928_add_inquiries.ts`
- Delete: `apps/cms/src/migrations/20260831_165928_add_inquiries.json`
- Delete: `apps/cms/src/migrations/20260921_210000_add_faq_category.ts`
- Delete: `apps/cms/src/migrations/20260923_125157_add_guest_cart_session.ts`
- Delete: `apps/cms/src/migrations/20260923_125157_add_guest_cart_session.json`
- Create: `apps/cms/src/scripts/reset-db.ts`

- [ ] **Step 1: Create `apps/cms/src/scripts/reset-db.ts`**

```ts
import pg from "pg";

const connectionString = process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/nexload_commerce_20";

const client = new pg.Client({ connectionString });

async function run() {
  console.log("Connecting to PostgreSQL...");
  await client.connect();
  console.log("Dropping public schema...");
  await client.query("DROP SCHEMA IF EXISTS public CASCADE;");
  console.log("Recreating public schema...");
  await client.query("CREATE SCHEMA public;");
  await client.query("GRANT ALL ON SCHEMA public TO postgres;");
  await client.query("GRANT ALL ON SCHEMA public TO public;");
  console.log("Database public schema reset successfully.");
  await client.end();
}

run().catch((err) => {
  console.error("Failed to reset database:", err);
  process.exit(1);
});
```

- [ ] **Step 2: Run reset script and remove old migration files**

Run: `node --import tsx apps/cms/src/scripts/reset-db.ts`
Expected: "Database public schema reset successfully."
Remove old migration files: `rm -f apps/cms/src/migrations/2026*`

---

### Task 5: Generate Fresh Unified Baseline Migration & Execute

**Files:**
- Create: `apps/cms/src/migrations/<timestamp>_baseline.ts`
- Create: `apps/cms/src/migrations/<timestamp>_baseline.json`
- Modify: `apps/cms/src/migrations/index.ts`

- [ ] **Step 1: Generate clean baseline migration with Payload CLI**

Run: `pnpm --filter cms payload migrate:create baseline`
Expected: Creates a single comprehensive migration file reflecting the exact current schema.

- [ ] **Step 2: Apply the migration to PostgreSQL**

Run: `pnpm --filter cms payload migrate`
Expected: Migration executes and creates all PostgreSQL tables, indexes, and constraints cleanly.

- [ ] **Step 3: Phase 2 Verification Gate**

Run: `pnpm --filter cms check-types`
Expected: PASS

---

## Phase 3: Kolahat.com ETL Importer & Data Normalization

### Task 6: Build Kolahat.com REST API Fetcher & Image Downloader

**Files:**
- Create: `apps/cms/src/scripts/kolahat-importer.ts`

**Interfaces:**
- Consumes: WooCommerce Store API (`https://kolahat.com/wp-json/wc/store/v1/products`) & WordPress REST API (`https://kolahat.com/wp-json/wp/v2/posts`).
- Produces: Optimized local WebP images in `apps/cms/src/seed/assets/images/` and raw structured datasets.

- [ ] **Step 1: Write `kolahat-importer.ts` script**

The script must:
1. Fetch product categories from `https://kolahat.com/wp-json/wc/store/v1/products/categories`.
2. Fetch ~50-80 top-quality products across all categories (with variations, colors, prices).
3. Fetch all 29 blog posts from `https://kolahat.com/wp-json/wp/v2/posts`.
4. Download images for each selected item, resize/compress using `sharp` to WebP, and save to `apps/cms/src/seed/assets/images/`.
5. Normalize fields:
   - Normalize categories into 4 clean parent slugs: `hats` (کلاه), `scarves-gloves` (شال و دستکش), `apparel-accessories` (پوشاک و اکسسوری), `other` (سایر).
   - Convert Toman prices from WooCommerce into IRR minor units (e.g. 169,000 Toman -> 1,690,000 IRR).
   - Convert WooCommerce HTML descriptions to clean paragraphs/headings for RichText.

- [ ] **Step 2: Execute importer to download seed assets and generate seed data**

Run: `node --import tsx apps/cms/src/scripts/kolahat-importer.ts`
Expected:
- ~80-120 images saved in `apps/cms/src/seed/assets/images/`.
- `apps/cms/src/seed/data/products.json` updated with real Kolahat products.
- `apps/cms/src/seed/data/blog.json` updated with 29 Kolahat articles.

---

### Task 7: Validate Normalized Data with Zod Schemas

**Files:**
- Modify/Verify: `apps/cms/src/seed/source-data.ts`
- Test: `apps/cms/src/seed/data/products.json`
- Test: `apps/cms/src/seed/data/blog.json`

- [ ] **Step 1: Run Zod schema validator against output JSON**

Write a small verification step in `source-data.ts` or standalone test:
```ts
import { loadSourceData } from "../source-data";

async function verify() {
  const data = await loadSourceData();
  console.log(`Successfully validated ${data.products.length} products and ${data.posts.length} blog posts.`);
}
verify();
```

- [ ] **Step 2: Phase 3 Verification Gate**

Run: `node --import tsx -e 'import("./apps/cms/src/seed/source-data.ts").then(m => m.loadSourceData()).then(d => console.log(`Validated ${d.products.length} products, ${d.posts.length} posts`))'`
Expected: Log showing parsed count with 0 Zod validation errors.

---

## Phase 4: Seed Orchestration & System Verification

### Task 8: Update Seed Logic for Canonical Categories and Variations

**Files:**
- Modify: `apps/cms/src/seed/catalog.ts`
- Modify: `apps/cms/src/seed/content.ts`

- [ ] **Step 1: Update `catalog.ts` to support mapped categories, tags, and product variants**

Ensure `seedCatalog`:
1. Creates canonical categories with proper parent-child relations.
2. Uploads local images from `seed/assets/images` via `payload.create({ collection: "media", ... })`.
3. Creates products, variants, tags, and pricing tiers.

- [ ] **Step 2: Update `content.ts` to seed all 29 articles**

Ensure `seedContent`:
1. Creates article categories.
2. Creates all 29 blog posts with featured media and lexical rich text.

---

### Task 9: Execute Complete Seed & Verify Entire Monorepo

**Files:**
- None (Execution & Verification)

- [ ] **Step 1: Run complete CMS Seed**

Run: `pnpm --filter cms seed`
Expected:
- Outputs summary table of created docs.
- Logs: `Complete KolahatBox CMS seed finished successfully.`
- All collections populated with `verifySeedCoverage()` passing.

- [ ] **Step 2: Run repository-wide type checks and linting**

Run: `pnpm check-types`
Expected: PASS across all packages (`apps/cms`, `apps/web`, `apps/api`, `packages/*`).

- [ ] **Step 3: Run repository workspace boundary checks**

Run: `pnpm check-workspace-boundaries`
Expected: PASS

- [ ] **Step 4: Commit changes cleanly**

```bash
git add docs/ apps/ packages/
git commit -m "feat(cms): standardize image pipeline, baseline migration, and kolahat seed data"
```
