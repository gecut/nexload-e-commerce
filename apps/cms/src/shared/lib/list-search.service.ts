import type { CollectionBeforeOperationHook, Where } from "payload";

import { isDeepStrictEqual } from "node:util";

import { type SearchableCollection, searchWhere } from "./list-search.util";
import { isStaff } from "./principal.access";

/** `false` in SQL: the text has no word to search, and bulk delete must not take every row for it. */
const matchesNothing: Where = { id: { in: [] } };

/** The text of the search group of Payload's list, `{ or: [{ <field>: { like: text } }, …] }` over exactly `fields`. */
function searchText(where: unknown, fields: readonly string[]): null | string {
  const [firstField] = fields;

  if (firstField === undefined || typeof where !== "object" || where === null || !("or" in where)) return null;
  if (!Array.isArray(where.or)) return null;
  const text: unknown = where.or[0]?.[firstField]?.like;

  if (typeof text !== "string") return null;

  return isDeepStrictEqual(where, { or: fields.map((field) => ({ [field]: { like: text } })) }) ? text : null;
}

/**
 * Lets staff find a person by full name and by any form of a mobile number in the lists of the panel. Payload searches
 * for the whole text in one field; this hook puts `searchWhere` in the place of that group and touches nothing else.
 *
 * Reading, counting, bulk edit and bulk delete all send the group, so an action reaches exactly the rows of the list.
 * The list and bulk delete put it last in `where.and`, bulk edit puts it before the chosen rows, so its place does not
 * count. A second click on a bulk delete that failed sends the group twice, so every group is replaced; the entries of
 * `and` only narrow each other. Without a group the arguments stay as they are. Payload adds the access rules afterwards.
 */
export function staffListSearch(collection: SearchableCollection): CollectionBeforeOperationHook {
  return ({ args, collection: { admin }, req }) => {
    if (!isStaff(req.user) || !("where" in args) || !args.where) return args;
    const fields = admin.listSearchableFields ?? [];
    const { where } = args;
    const replacement = (text: string) => searchWhere(collection, text) ?? matchesNothing;
    const wholeText = searchText(where, fields);

    if (wholeText !== null) return { ...args, where: replacement(wholeText) };
    if (!Array.isArray(where.and)) return args;
    const texts = where.and.map((entry) => searchText(entry, fields));

    if (texts.every((text) => text === null)) return args;
    const and = where.and.map((entry, index) => {
      const text = texts[index] ?? null;

      return text === null ? entry : replacement(text);
    });

    return { ...args, where: { ...where, and } };
  };
}
