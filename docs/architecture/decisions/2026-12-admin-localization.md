# Keep the CMS admin label maps next to persianPlugin

## Status

Superseded by the design of 2026-12-23 (`docs/superpowers/specs/2026-12-23-admin-panel-support-redesign-design.md`), Part 6, item 1. That item replaces the decision to keep every label and description map: a shop screen owns its texts, and the nine SDK collections have theirs in `apps/cms/src/shared/lib/_admin-sdk-copy.constants.ts`. The label maps and `admin-localization.util.ts` are deleted. The section "Slug uniqueness" stays valid.

Before that: accepted, 2026-12-03.

## Context

`apps/cms/src/payload.config.ts` installs `nexloadPreset()` from `@nexload-sdk/payload-preset` (`1.1.0`). The preset installs `persianPlugin()`. The same config wraps every collection in `localizeCollection` and every global in `localizeGlobal` from `apps/cms/src/shared/lib/admin-localization.util.ts`. Design D3 asked whether the plugin and the label maps supply the same text.

## Method

Source inspection, not the Admin UI. Starting the CMS in dev mode can push schema changes to the developer database, so the CMS was not started. The plugin source read is `apps/cms/node_modules/@nexload-sdk/payload-preset/dist/index.js`. The preset's other plugins (`payloadFieldsPlugin`, `afterCommitPlugin`, `auditPlugin`) were checked for label changes too.

## Findings

`persianPlugin()` (`dist/index.js` lines 74-84) changes only top-level config:

- `i18n.supportedLanguages.fa`: Payload's built-in `fa` bundle from `@payloadcms/translations`, only when the host has not set it (lines 21-29). When the host sets no languages, it also adds `en`.
- `i18n.fallbackLanguage`: `"fa"`, only when unset.
- `localization.locales`: `rtl: true` on an existing `fa` locale. The CMS has no `localization`, so this does nothing.
- `admin.timezones`: default `Asia/Tehran` and a `تهران` timezone option (lines 17, 62-73).

The plugin sets no collection, global or field `label`, `labels` or `admin.description`. `payloadFieldsPlugin` adds `beforeOperation` hooks and an endpoint only. It does not change labels.

`admin-localization.util.ts` supplies only entity-specific text:

- `entityDescriptions` and `globalDescriptions`: `admin.description` per collection and global slug.
- `fieldLabels` and `fieldDescriptions`: per field name.
- `optionLabels`: per select option value.

None of these is a generic admin UI string. The generic strings come from the `fa` bundle, which neither file defines.

Overlap: none.

## Decision

Change nothing in `admin-localization.util.ts`. Keep every label and description map.

## Slug uniqueness

Collections that use `canonicalSlug` (`packages/schema/src`), checked against `pg_indexes` in the dev database (read-only query).

| Collection | Table | Schema `unique` | Unique index |
| --- | --- | --- | --- |
| `products` | `products` | yes | yes, `products_slug_idx` |
| `categories` | `categories` | yes | yes, `categories_slug_idx` |
| `tags` | `tags` | yes | yes, `tags_slug_idx` |
| `articles` | `articles` | yes | yes, `articles_slug_idx` |
| `article-categories` | `article_categories` | yes | yes, `article_categories_slug_idx` |
| `pages` | `pages` | yes | yes, `pages_slug_idx` |

The version tables `_articles_v` and `_pages_v` have non-unique `version_slug` indexes. This is correct: one document has many versions with the same slug.

No slug column on a `canonicalSlug` collection is missing a unique index. There is no pending slug schema change. The dev database does not look out of date for any slug table.

## Open items

- `payload.config.ts` also sets `i18n.supportedLanguages: { fa }` and `fallbackLanguage: "fa"`. This duplicates the plugin defaults, but it is not removable without a behavior change: without it the plugin adds `en` as a second admin language. It is outside this task's files.
- The dev database still has migration `20261003_120000_order_sequence` not applied and one pending column from a Payload upgrade. Neither affects slugs.
