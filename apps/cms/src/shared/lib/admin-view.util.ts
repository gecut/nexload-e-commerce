import type { CollectionConfig, SelectField } from "payload";

import type { FormEntry } from "./admin-form-view.util";

import { refusal } from "./_form-fields.util";
import { mapFields } from "./_map-fields.util";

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

/** The field `status`, wherever the layout has put it. */
function findStatus(collection: CollectionConfig): SelectField | undefined {
  const found: SelectField[] = [];

  mapFields(collection.fields, (field, path) => {
    if (path === "status" && field.type === "select") found.push(field);

    return field;
  });

  return found[0];
}

/** The tabs above the table. They replace what stands there, such as the English filter buttons of a package. */
function statusTabs(collection: CollectionConfig, values: string[]) {
  const status = findStatus(collection);
  const tabs = values.map((value) => {
    const option = status?.options.find((candidate) => typeof candidate === "object" && candidate.value === value);

    if (typeof option !== "object") {
      throw refusal(collection.slug, `tab "${value}" is no option of "status"`);
    }

    return { label: option.label, value };
  });

  return { clientProps: { label: status?.label, tabs }, path: "@/admin/lists/status-tabs.comp.client#StatusTabs" };
}

/** Turns the list half of a view entry into Payload's list options. What the entry does not name stays. */
export function applyListView(collection: CollectionConfig, list: ListView): CollectionConfig {
  return {
    ...collection,
    admin: {
      ...collection.admin,
      ...(list.tabs === undefined ? {} : {
        components: { ...collection.admin?.components, beforeListTable: [statusTabs(collection, list.tabs)] },
      }),
      ...(list.hint === undefined ? {} : { description: list.hint }),
      ...(list.search === undefined ? {} : { listSearchableFields: [...list.search] }),
      defaultColumns: list.columns,
      pagination: listPagination,
    },
  };
}
