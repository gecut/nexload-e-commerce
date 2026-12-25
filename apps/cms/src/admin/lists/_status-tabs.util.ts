import type { Where } from "payload";

export type StatusTab = { label: string; value: string };

/**
 * The filter of a tab; null is «همه». Always the short form of a link: after a reload the long form of the filter panel
 * would open that panel.
 */
export function tabWhere(value: null | string): Where {
  return value === null ? {} : { status: { equals: value } };
}

/** The only condition of a filter, in the short form or in the form of the filter panel. */
function onlyCondition(where: Where): undefined | Where {
  const [key, ...others] = Object.keys(where);

  if (others.length > 0) return undefined;
  if (key !== "or" && key !== "and") return where;

  const [first, ...rest] = where[key] ?? [];

  return first && rest.length === 0 ? onlyCondition(first) : undefined;
}

/** The status that a list is filtered by. Null: no filter. Undefined: any other filter, so no tab is on. */
export function activeTab(where: undefined | Where): null | string | undefined {
  // The panel leaves an empty `or` when a person removes its last filter.
  if (!where || Object.keys(where).length === 0 || (Object.keys(where).length === 1 && where.or?.length === 0)) {
    return null;
  }

  const condition = onlyCondition(where)?.status;

  if (!condition || Array.isArray(condition) || Object.keys(condition).length !== 1) return undefined;

  return typeof condition.equals === "string" ? condition.equals : undefined;
}
