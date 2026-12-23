import type { CollectionConfig, Config, GlobalConfig, Plugin } from "payload";

import { attachFieldComponents, withExplicitTimestamps } from "./_admin-field-components.util";
import { adminCollectionGroups, adminGlobalGroups, adminNavGroups } from "./_admin-navigation.constants";
import { localizeCollection, localizeGlobal } from "./admin-localization.util";

/*
 * Runs after the SDK plugins have added their collections (they run at the default order 0) and before the preset's
 * fields and audit plugins (900, 1000), so every collection, the SDK's included, gets the same Persian labels,
 * the same field and cell components and one nav group from one map. No stored field, type or option value changes.
 *
 * The collection order is not free: Postgres index names that would collide get a `_1` suffix in collection order
 * (`customer_product_idx` on `wishlist_items`, `customer_product_1_idx` on `reviews`). Collections without a group
 * (the hidden ones) therefore stay first, in their declared order, and the grouped ones keep their declared order
 * inside a group. Moving a collection between groups can rename an index: run
 * `pnpm payload migrate:create schema-check --skip-empty` afterwards; it must create no file.
 */
const ADMIN_PRESENTATION_ORDER = 500;

// An ungrouped collection ranks -1, so it sorts before every group.
const groupRank = (group: string | undefined) => adminNavGroups.findIndex((name) => name === group);

function presentCollection(collection: CollectionConfig): CollectionConfig {
  const localized = withExplicitTimestamps(localizeCollection(collection));
  const presented = { ...localized, fields: attachFieldComponents(localized.fields) };
  const group = adminCollectionGroups[collection.slug];

  return group ? { ...presented, admin: { ...presented.admin, group } } : presented;
}

function presentGlobal(global: GlobalConfig): GlobalConfig {
  const localized = localizeGlobal(global);
  const presented = { ...localized, fields: attachFieldComponents(localized.fields) };
  const group = adminGlobalGroups[global.slug];

  return group ? { ...presented, admin: { ...presented.admin, group } } : presented;
}

export const adminPresentationPlugin: Plugin = Object.assign(
  (config: Config): Config => ({
    ...config,
    // Payload orders nav groups by the first collection it meets in each, so the collections follow the group order.
    collections: (config.collections ?? [])
      .map(presentCollection)
      .map((collection, index) => ({ collection, index, rank: groupRank(adminCollectionGroups[collection.slug]) }))
      .sort((left, right) => left.rank - right.rank || left.index - right.index)
      .map(({ collection }) => collection),
    globals: (config.globals ?? []).map(presentGlobal),
  }),
  { order: ADMIN_PRESENTATION_ORDER },
);
