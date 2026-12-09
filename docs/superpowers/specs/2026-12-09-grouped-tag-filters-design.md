# Grouped feature filters — design

Date: 2026-12-09. Owner approved the proposal in chat.

## Intent

The shop's «ویژگی‌ها» filter is one flat wall of 31 chips that mixes six kinds of thing (season,
material, style, customisation, audience, promotion). Group them so a visitor scans a few short,
named rows, and move the promotional ones out of the filter panel.

## Decisions

- **Data owns the grouping.** The tag entity gets a required `group` select:
  - values: `season | material | style | customization | audience | promo | other`;
  - Persian labels in the admin;
  - default `other`, so a new tag is never lost: it shows under «سایر» until an admin files it.
- **Migration.**
  - Adds the column and its index.
  - Backfills the 31 known tags by slug, with the same map as the seed. The live data needs no
    manual pass for these; admins only review it.
- **Contract.** `tagProjectionSchema` gains `group`, so both CMS facets and API facets carry it.
- **Filter panel (desktop and mobile sheet: the same `CatalogTagFields`):**
  - One fold per group, in a fixed order: فصل، جنس، مدل، سفارشی‌سازی، مخاطب، سایر.
  - Each fold uses the same fold pattern as the category filter.
  - فصل and جنس start open; the rest start closed.
  - A closed fold that holds selected tags shows their count («جنس · ۲») and opens by itself on
    load.
  - An empty group is not rendered.
  - «نمایش همه (n)» is removed.
- **Promotional tags (`promo`) leave the panel.**
  - They become quick toggle chips in a row under the toolbar: «پرفروش», «تخفیف ویژه», and so on.
  - They use the same `tag` URL parameter, so filtering logic is unchanged.
- **Duplicates:**
  - «بافت و زمستانی» and «اکسسوری و ملزومات» are filed under `style`.
  - The «کیف‌های …» tags are filed under `promo`.
  - Nothing is deleted (builder's call: deleting CMS data is the owner's decision).

## Non-goals

No change to tag filtering logic, the URL shape, or category filtering.

## Left to the builder

Exact spacing; verify at 1440 and 375.
