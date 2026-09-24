# Image delivery contract

## CMS media

Payload owns uploads and the shared `cms_media` volume. The unchanged
`ghcr.io/gecut/nginx/cdn:2.0.0` container serves that volume at
`https://cdn.kolahatbox.ir/media/<filename>`. CMS projections construct URLs
from `filename` and `sizes.*.filename`, not from Payload's `/api/media/file/`
URLs. The `mediaProjection` network shape remains unchanged.

Payload converts images to WebP at upload: original at most 1920 × 1920
(quality 82), thumbnail 160 × 160 (quality 80), card inside 640 × 640
(quality 80), and large inside 1280 × 1280 (quality 82). NGINX automatic
WebP conversion stays off. Storefront CMS images use `CdnImage` with
`unoptimized` and choose the smallest suitable CMS variant.

A media file and its generated variants are immutable. Editing `alt` or
`caption` is allowed. Replacing a file, cropping, changing its focal point,
changing image metadata, and deleting a Media record are blocked. To replace
an image, upload a new Media record and update the product/article reference.
Keep the old files and variants at least one year; watch volume usage.

## Web images

UI source images live in `apps/web/assets/source/kolahatbox`. Run
`pnpm --filter web assets:build` after adding or editing a source. Commit the
source, `apps/web/public/_assets` output, and
`apps/web/src/shared/config/assets-manifest.json`. The generator uses the
CMS-matched Sharp version, WebP quality 82, no enlargement, and a 16-digit
SHA-256 digest of each output's bytes in the filename. Animated WebP frames
are copied byte-for-byte. It never removes old hashed outputs.

Use `siteAssets`, `brandLogos`, or `portfolioImages` and `StaticImage` for
project images. Its loader selects a generated width and serves `/_assets`
directly; a single-size image is served without runtime optimization.
Animation frames resolve through `assetUrl`. Preserve useful `sizes`, LCP
preload, image dimensions and Persian alternative text when changing UI.
`pnpm --filter web assets:check` rejects a missing output, changed output,
or stale manifest and is part of the Web build and container CI.

Web remains the origin for `/_next/static` and `/_assets`; no `assetPrefix`
is configured. Next.js owns the cache header on `/_next/static`. Web sets
`public, max-age=31536000, immutable` on `/_assets`. Stable URLs such as
favicons, install icons, `manifest.webmanifest`, and OG image use
`public, max-age=300, s-maxage=3600` and require a targeted purge after a
change. See [the CDN runbook](../operations/MIZBANCLOUD-CACHE.md).
