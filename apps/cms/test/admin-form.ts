import type { CollectionConfig, Field, SanitizedConfig, Tab } from "payload";

import assert from "node:assert/strict";

import { match, P } from "ts-pattern";

import { isShown } from "../src/shared/lib/_form-fields.util";
import { mapFields } from "../src/shared/lib/_map-fields.util";

function heading(label: Tab["label"] | false): string {
  if (typeof label !== "string") {
    throw new TypeError("a section or tab has no plain label");
  }

  return label;
}

const isBeside = ({ admin }: Field) => Boolean(admin && "position" in admin && admin.position === "sidebar");

const place = (field: Field): unknown[] => match(field)
  .with({ type: "row" }, ({ fields }) => [outline(fields)])
  .with({ type: "tabs" }, ({ tabs }) => (
    tabs.map((tab) => ({ [heading(tab.label)]: outline(tab.fields) }))
  ))
  .with({ type: "collapsible" }, ({ fields, label }) => [{ [heading(label as Tab["label"])]: outline(fields) }])
  .with({ name: P.string, type: "group" }, ({ fields, name }) => [{ [name]: outline(fields) }])
  .with({ type: "group" }, ({ fields, label }) => [{ [heading(label as Tab["label"])]: outline(fields) }])
  // Fields are open: every other type holds data, or it is a component, and has a name.
  .otherwise(({ name }) => [name]);

const outline = (fields: Field[]): unknown[] => fields.filter(isShown).flatMap(place);

/**
 * What a person sees on a page, top to bottom: a name for a field, an array for fields side by side, and
 * `{ [heading]: […] }` for a section or a tab. A group with a name stands under that name, because its heading is
 * optional; a list is one field. The side card comes first, as `{ sidebar: […] }`. Hidden fields are left out.
 */
export function formOutline(fields: Field[]): unknown[] {
  const beside = outline(fields.filter(isBeside));
  const main = outline(fields.filter((field) => !isBeside(field)));

  return beside.length > 0 ? [{ sidebar: beside }, ...main] : main;
}

/** Finds pages and fields in the built config by their names, and fails when one is not there. */
export function pagesOf({ collections, globals }: SanitizedConfig) {
  const collection = (slug: string) => {
    const found = collections.find((candidate) => candidate.slug === slug);

    assert.ok(found, slug);

    return found as unknown as CollectionConfig;
  };

  /** Every field of a collection or a global by its path, containers without a name left out. */
  const fieldsOf = (slug: string) => {
    const page = [...collections, ...globals].find((candidate) => candidate.slug === slug);
    const found = new Map<string, Field>();

    assert.ok(page, slug);
    mapFields(page.fields as Field[], (field, path) => {
      if ("name" in field) {
        assert.ok(!found.has(path), `${slug}.${path} stands there once`);
        found.set(path, field);
      }

      return field;
    });

    return found;
  };

  const fieldOf = (slug: string, name: string) => {
    const field = fieldsOf(slug).get(name);

    assert.ok(field, `${slug}.${name}`);

    return field as Field & { index?: boolean; label?: unknown };
  };

  const adminOf = (slug: string, name: string) => (
    fieldOf(slug, name).admin as Record<string, unknown> | undefined
  );

  return { adminOf, collection, fieldOf, fieldsOf };
}
