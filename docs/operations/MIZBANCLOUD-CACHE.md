# MizbanCloud static cache rollout

## Scope and prerequisites

This phase caches only public immutable files. Web, API and media are proxied
through the MizbanCloud free plan; its advertised minimum Edge TTL is 60
minutes. Keep `Ignore Cache-Control` **off**. Keep NGINX CDN image at
`ghcr.io/gecut/nginx/cdn:2.0.0`, `NGINX_AUTO_WEBP=off`, and the media volume
mounted at `/data/media`. Web remains the origin of its own build files.

Do not create a cache-everything rule for HTML, RSC, API, `/_next/image`,
health, payment, or `/api/revalidate`. API responses carry `private,
no-store`; cookies and CORS headers must survive. This runbook does not
configure TLS, edge purge, or caching inside NGINX.

## Rules in the MizbanCloud panel

Create rules per hostname. Put these specific paths ahead of broader rules.
Set cache level to **without QueryString** and Browser TTL to one year.
Set Edge TTL to one year, or the largest permitted value if the free panel
caps it. Leave Ignore Cache-Control off for all three.

| Host | Path | Cache level | Edge TTL | Browser TTL |
| --- | --- | --- | --- | --- |
| `kolahatbox.ir` | `/_next/static/*` | Without QueryString | 1 year / panel maximum | 1 year |
| `kolahatbox.ir` | `/_assets/*` | Without QueryString | 1 year / panel maximum | 1 year |
| `cdn.kolahatbox.ir` | `/media/*` | Without QueryString | 1 year / panel maximum | 1 year |

The origin `/_assets` header is one-year immutable. The existing media
origin sends `public, max-age=31536000, immutable, s-maxage=31536000` for
images. Leave Next.js's own `/_next/static` header alone. If a named stable
file changes, purge only its URL. Do not purge hashed files in routine
deployments; old asset and media files must remain available for old clients
and deployments.

## Release order

1. Deploy CMS URL projection and Media immutability, Web generated assets,
   API no-store, and origin headers. The Web Docker build passes `BUILD_REV`
   from the image's Git SHA into Next.js `deploymentId`.
2. Before enabling panel rules, upload a real Media image. Confirm the
   projection references `/media/<encoded-filename>` and its thumbnail,
   card and large URLs. Check all four through `cdn.kolahatbox.ir`.
3. Fetch a real `/_next/static/...` and a manifest-listed `/_assets/...`
   through `kolahatbox.ir`. Confirm HTTP 200 and expected immutable headers.
4. Enable the three panel rules above, one hostname at a time.
5. From one location, make several GET requests for each sample. Record
   status, `mc-cache-status`, `Cache-Control`, `Vary`, response length, and
   SHA-256 of the body. Once warm, immutable files should be HIT and have
   identical bytes. Probe an authenticated API GET, HTML/RSC, health,
   payment callback, revalidation route, and missing media path for no
   accidental HIT or leaked content. Review the panel Cached/Missed and
   error reports during the first 24 hours.

Example probe (replace paths with deployed files):

```bash
curl -fsS -D /tmp/cdn-headers -o /tmp/cdn-body 'https://kolahatbox.ir/_assets/kolahatbox/logo-32-a34b7752df1493f9.webp'
rg -i '^(HTTP/|cache-control:|vary:|mc-cache-status:|content-type:)' /tmp/cdn-headers
shasum -a 256 /tmp/cdn-body
```

At the NGINX origin, additionally check MIME type, exactly one
`Cache-Control`, at most one `Vary`, 304 on `If-None-Match`, and 404 with
`no-store` for absent files. Run `nginx -t` against the image's rendered
configuration and verify a real container startup with a mounted test file.
These require a running Docker daemon and a test volume; do not infer them
from source inspection.

## Rollback and retention

If an edge rule caches a dynamic response, disable that rule and purge the
affected URL. Preserve old hashed Web outputs and old Media files for at
least one year. Monitor Web image and `cms_media` disk usage; arrange an
explicit retention review before deleting anything. HTML and public API
edge caching need separate measurement and design.

References: [MizbanCloud cache](https://docs.mizbancloud.com/cdn/cache),
[page rules](https://docs.mizbancloud.com/cdn/page-rule),
[reports](https://docs.mizbancloud.com/cdn/reports).
