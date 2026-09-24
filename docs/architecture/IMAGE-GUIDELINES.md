# Image Architecture & Delivery Guidelines

This document defines the image optimization, sizing, storage, and consumption contracts for Nexload E-Commerce. All future AI agents and developers working on `apps/cms` or `apps/web` MUST adhere to these rules.

---

## 1. Architectural Principles

### 1.1 Why `unoptimized: true` on Storefront
In production, all media assets uploaded to Payload CMS are stored on a shared storage volume directly served by an **NGINX CDN** (`https://cdn.nexload.ir/media/...`).
- **No Node.js CPU Waste:** Next.js runtime image optimization (`_next/image`) performs dynamic on-the-fly resizing and WebP conversion on the Node.js server. When an NGINX CDN is in front, this is completely redundant, consumes server CPU/RAM, and inflates Time-To-First-Byte (TTFB).
- **Line-Speed Static Delivery:** NGINX serves pre-optimized static files via kernel-level `sendfile` with long-lived immutable cache headers (`Cache-Control: public, max-age=31536000, immutable`).
- **Standard:** All CMS-uploaded images displayed in `apps/web` must be rendered with `unoptimized` enabled, preferably using the shared `<CdnImage />` component.

---

## 2. Upload-Time Optimization (CMS Layer)

Image compression and variant generation occur **once at upload time** inside Payload CMS using `sharp`.

### 2.1 Media Collection Upload Rules
In [`Media.collection.ts`](file:///Users/mm25zamanian/Codes/nexload-e-commerce/apps/cms/src/modules/catalog/media.collection.ts):
1. **Original File Cap (`resizeOptions`):** Maximum dimensions are capped at `1920x1920` (inside, `withoutEnlargement: true`). This prevents unbounded 20MB raw camera photos from bloating storage.
2. **Format Conversion (`formatOptions`):** All uploaded raster images (JPEG, PNG) are automatically converted to **WebP** (`quality: 82`).
3. **MIME Types:** Allowed types are restricted to `["image/jpeg", "image/png", "image/webp", "image/avif"]`.

### 2.2 Standard Image Sizes
| Size Name | Target Width | Target Height | Fit Mode | Quality | Primary UI Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`thumbnail`** | 160px | 160px | `cover` | 80 (WebP) | Cart item rows, drawer items, checkout panel list, notifications, admin thumbnails |
| **`card`** | 640px | 640px | `inside` | 80 (WebP) | Product catalog grid cards, category carousels, blog article cards, related products |
| **`large`** | 1280px | 1280px | `inside` | 82 (WebP) | Product detail page hero gallery, blog post featured hero, full-width modal zoom |
| **Original** | Max 1920px | Max 1920px | `inside` | 82 (WebP) | Lightbox full-res inspection, high-DPI desktop viewports |

---

## 3. Projection & Contracts

The shared CMS contract defines `mediaProjectionSchema` in [`packages/contracts/src/cms/index.ts`](file:///Users/mm25zamanian/Codes/nexload-e-commerce/packages/contracts/src/cms/index.ts):

```ts
export const mediaProjectionSchema = z.object({
  id: mediaEntity.idSchema,
  alt: mediaEntity.fields.alt.schema,
  url: z.url(),                         // Full URL of the primary image (max 1920px)
  cardUrl: z.url().nullable().optional(),      // 640px variant URL
  thumbnailUrl: z.url().nullable().optional(), // 160px variant URL
  largeUrl: z.url().nullable().optional(),     // 1280px variant URL
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
});
```

The CMS operations mapper `toMedia()` automatically maps `media.sizes` into absolute CDN URLs using the incoming request origin.

---

## 4. Storefront Consumption Best Practices (`apps/web`)

### 4.1 Preferred Component
Always use [`<CdnImage />`](file:///Users/mm25zamanian/Codes/nexload-e-commerce/apps/web/src/shared/ui/cdn-image.tsx) (or its ergonomic alias `AppImage`) across the storefront:

```tsx
import { CdnImage } from "@/shared/ui/cdn-image";

// Example 1: Cart item row using media projection & thumbnail variant
<CdnImage
  alt={item.product.title}
  media={item.product.image}
  variant="thumbnail"
  fallbackType="product"
  fill
  className="object-contain p-1.5"
  sizes="88px"
/>

// Example 2: Product grid card using card variant (640px)
<CdnImage
  alt={product.title}
  media={product.image}
  variant="card"
  fallbackType="product"
  fill
  className="object-contain"
  sizes="(max-width: 639px) 80vw, (max-width: 1023px) 45vw, 22vw"
/>

// Example 3: Blog card with article fallback
<CdnImage
  alt={article.title}
  media={article.featuredImage}
  variant="card"
  fallbackType="article"
  fill
  className="object-cover"
/>

// Example 4: Direct static asset path
<CdnImage
  alt="لوگوی فروشگاه"
  src={siteAssets.logo}
  fallbackType="brand"
  width={34}
  height={34}
  priority
/>
```

### 4.2 Component Features
1. **Dual Input Support:** Accepts either CMS `media` projection objects (with automatic size resolution) or raw string `src`.
2. **Variant Selection:** `variant="thumbnail" | "card" | "large" | "original"` automatically selects the right optimized WebP dimension.
3. **Partial Loading UX:** Zero Cumulative Layout Shift (CLS) with an accessible shimmer skeleton pulse while downloading.
4. **Smooth Cross-Fade:** Smooth 300ms fade-in transition (`opacity-0` -> `opacity-100`) on complete image load (respecting `motion-reduce`).
5. **Semantic Fallback Presets:** `fallbackType="product" | "article" | "brand" | "generic"` with themed Solar icons and accessible text.
6. **Smart Retry:** Interactive retry button on network drop or loading failure.
7. **Local Dev & Seed Proxy:** `next.config.ts` rewrite `/media/:path*` -> `${CMS_URL}/media/:path*` ensures local seed media loads seamlessly without broken images.

### 4.3 Rules for Future AI Agents
- **DO NOT** use raw `<img>` or unconfigured `next/image` in `apps/web`.
- **DO NOT** remove `unoptimized` from CDN-delivered images.
- **DO NOT** use full-res `url` where `thumbnail` or `card` variants are available.
- **ALWAYS** include descriptive Persian `alt` text for accessibility.
- **ALWAYS** preserve container aspect ratios (`aspect-square`, `aspect-16/10`) to eliminate CLS.
