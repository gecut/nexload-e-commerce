# A shop screen owns its own Persian texts

## Status

Accepted, 2026-12-23. It replaces the decision of 2026-12-03 to keep one file with label maps for the whole panel.

## Context

`nexloadPreset()` in `apps/cms/src/payload.config.ts` installs `persianPlugin()` of `@nexload-sdk/payload-preset`. The plugin gives the panel Payload's own `fa` texts and the timezone of Tehran. It sets no label or description of a collection, a global or a field, so those texts must come from the shop.

## Decision

- The name and the help of a field, a collection or an option stand in its entity or its collection file.
- The collections that the SDK adds have their texts in `apps/cms/src/shared/lib/_admin-sdk-copy.constants.ts`.
- `payload.config.ts` sets `supportedLanguages: { fa }` itself. Without it the plugin would add English as a second language of the panel.

The recipes are in [ADMIN-PANEL.md](../ADMIN-PANEL.md).

## Slug uniqueness

Every collection with a `canonicalSlug` (products, categories, tags, brands, articles, article categories, pages) has a unique index on it. The version tables `_articles_v` and `_pages_v` have indexes on `version_slug` that are not unique. This is correct: one document has many versions with the same slug.
