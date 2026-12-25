import type { CollectionConfig, Config, CustomComponent, DocumentTabCondition, EditConfig, GlobalConfig, Plugin } from "payload";

import { deepMergeSimple } from "@payloadcms/translations/utilities";

import { attachFieldComponents, withExplicitTimestamps } from "./_admin-field-components.util";
import { adminCollectionGroups, adminGlobalGroups, type AdminNavGroup, adminNavGroups } from "./_admin-navigation.constants";
import { applySdkCopy } from "./_admin-sdk-copy.util";
import { adminTranslations } from "./_admin-translations.constants";
import { adminGlobalViews, adminViews } from "./_admin-views.constants";
import { withoutLockedBulkEdit } from "./_locked-bulk-edit.util";
import { nameInvalidFields } from "./_validation-messages.util";
import { applyFormView } from "./admin-form-view.util";
import { applyListView } from "./admin-view.util";

/*
 * Runs after the SDK plugins have added their collections (they run at the default order 0) and before the preset's
 * fields and audit plugins (900, 1000), so the SDK's collections can get their Persian texts, and every collection the
 * same field and cell components and one nav group from one map. No stored field, type or option value changes.
 *
 * The collection order is not free: Postgres index names that would collide get a `_1` suffix in collection order
 * (`customer_product_idx` on `wishlist_items`, `customer_product_1_idx` on `reviews`; `customer_idempotencyKey_idx` on
 * `orders`, with the suffix on `custom_orders`). Collections without a group (the hidden ones) and the daily ones,
 * whose group is `false`, therefore stay first, in their declared order, and the grouped ones keep their declared order
 * inside a group. Moving a collection between groups can rename an index: run
 * `pnpm payload migrate:create schema-check --skip-empty` afterwards; it must create no file.
 */
const ADMIN_PRESENTATION_ORDER = 500;

// `false` and no group rank -1, so these collections sort before every group.
const groupRank = (group: AdminNavGroup | false | undefined) => adminNavGroups.findIndex((name) => name === group);

/*
 * Payload's own rule for the versions tab. Without that tab the edit tab would stand alone and lead nowhere, so it
 * follows the same rule. `Partial`, because Payload passes a collection or a global, never both as its type says.
 */
const hasVersionsTab = (
  { collectionConfig, globalConfig, permissions }: Partial<Parameters<DocumentTabCondition>[0]>,
) => Boolean(
  (collectionConfig?.versions && permissions?.collections?.[collectionConfig.slug]?.readVersions)
  || (globalConfig?.versions && permissions?.globals?.[globalConfig.slug]?.readVersions),
);

const withEditTabCondition = <Components extends { views?: { edit?: EditConfig } }>(components?: Components) => ({
  ...components,
  views: {
    ...components?.views,
    // The cast is for the index signature of `EditConfig`, which accepts no spread of its own optional keys.
    edit: {
      ...components?.views?.edit,
      default: {
        ...components?.views?.edit?.default,
        tab: { ...components?.views?.edit?.default?.tab, condition: hasVersionsTab },
      },
    } as EditConfig,
  },
});

/** After a refused save every form goes to its first wrong field. Payload has no such step. */
const withFirstWrongField = <Slots extends { beforeDocumentControls?: CustomComponent[] }>(slots?: Slots) => ({
  ...slots,
  beforeDocumentControls: [
    ...slots?.beforeDocumentControls ?? [],
    "@/admin/fields/first-wrong-field.comp.client#FirstWrongField",
  ],
});

function presentCollection(collection: CollectionConfig): CollectionConfig {
  const named = withExplicitTimestamps({ ...collection, fields: nameInvalidFields(collection.fields) });
  const view = adminViews[collection.slug];
  const fields = attachFieldComponents(named.fields);
  const arranged = view?.form ? applyFormView(fields, view.form, collection.slug) : fields;
  const attached = { ...named, fields: withoutLockedBulkEdit(arranged) };
  const presented = view ? applyListView(attached, view.list) : attached;
  const group = adminCollectionGroups[collection.slug];

  return {
    ...presented,
    admin: {
      ...presented.admin,
      ...(group === undefined ? {} : { group }),
      components: {
        ...withEditTabCondition(presented.admin?.components),
        edit: withFirstWrongField(presented.admin?.components?.edit),
      },
      hideAPIURL: true,
    },
  };
}

function presentGlobal(global: GlobalConfig): GlobalConfig {
  const fields = attachFieldComponents(nameInvalidFields(global.fields));
  const form = adminGlobalViews[global.slug];
  const presented = { ...global, fields: form ? applyFormView(fields, form, global.slug) : fields };
  const group = adminGlobalGroups[global.slug];

  return {
    ...presented,
    admin: {
      ...presented.admin,
      ...(group ? { group } : {}),
      components: {
        ...withEditTabCondition(presented.admin?.components),
        // The name that Payload gives this slot in a global.
        elements: withFirstWrongField(presented.admin?.components?.elements),
      },
      hideAPIURL: true,
    },
  };
}

export const adminPresentationPlugin: Plugin = Object.assign(
  (config: Config): Config => ({
    ...config,
    // Payload orders nav groups by the first collection it meets in each, so the collections follow the group order.
    collections: applySdkCopy(config.collections ?? [])
      .map(presentCollection)
      .map((collection, index) => ({ collection, index, rank: groupRank(adminCollectionGroups[collection.slug]) }))
      .sort((left, right) => left.rank - right.rank || left.index - right.index)
      .map(({ collection }) => collection),
    globals: (config.globals ?? []).map(presentGlobal),
    i18n: { ...config.i18n, translations: deepMergeSimple(config.i18n?.translations ?? {}, adminTranslations) },
  }),
  { order: ADMIN_PRESENTATION_ORDER },
);
