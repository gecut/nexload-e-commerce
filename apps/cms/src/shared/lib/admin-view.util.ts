import type { CollectionConfig } from "payload";

import type { FormEntry } from "./admin-form-view.util";

/** What a list of the panel shows. `hint` stands under its title; `tabs` are values of the field `status`. */
export type ListView = {
  columns: string[];
  hint?: string;
  search?: readonly string[];
  tabs?: string[];
};

/** Everything the panel shows of one collection. */
export type AdminView = { form?: FormEntry[]; list: ListView };

const listPagination = { defaultLimit: 25, limits: [25, 50, 100] };

/** Turns the list half of a view entry into Payload's list options. What the entry does not name stays. */
export function applyListView(collection: CollectionConfig, list: ListView): CollectionConfig {
  return {
    ...collection,
    admin: {
      ...collection.admin,
      ...(list.hint === undefined ? {} : { description: list.hint }),
      ...(list.search === undefined ? {} : { listSearchableFields: [...list.search] }),
      defaultColumns: list.columns,
      pagination: listPagination,
    },
  };
}
