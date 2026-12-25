import type { CollapsibleField, Field, GroupField, RowField } from "payload";

export const refusal = (slug: string, reason: string) => new Error(`admin view "${slug}": ${reason}`);

export const isHidden = (field: Pick<Field, "admin">) => Boolean(field.admin && "hidden" in field.admin && field.admin.hidden);

export const isReadOnly = (field: Pick<Field, "admin">) => Boolean(
  field.admin && "readOnly" in field.admin && field.admin.readOnly,
);

export const isShown = (field: Pick<Field, "admin">) => !(
  isHidden(field)
  || ("hidden" in field && field.hidden)
  || (field.admin && "disabled" in field.admin && field.admin.disabled)
);

/** Payload opens the side card for every field with this position, so only `{ sidebar }` gives it. */
function withoutPosition(field: Field): Field {
  if (!field.admin || !("position" in field.admin)) {
    return field;
  }
  const { position: _own, ...admin } = field.admin;

  return { ...field, admin } as Field;
}

/** What a container without a name says about itself goes away when it is opened, so it must say nothing. */
function requirePlain(slug: string, type: string, container: Pick<Field, "admin">): void {
  if (container.admin?.condition || !isShown(container)) {
    throw refusal(slug, `a ${type} without a name has a condition or is hidden`);
  }
}

const isContainer = (field: Field): field is CollapsibleField | GroupField | RowField => (
  field.type === "collapsible" || field.type === "group" || field.type === "row"
);

/**
 * Opens the containers without a name, so that every field stands under its own name. A tab with a name holds data
 * under that name. `mapFields` walks into such a tab, but here its fields would lose the name, so it is refused.
 */
function openContainers(slug: string, fields: Field[]): Field[] {
  return fields.flatMap((field) => {
    if (field.type === "tabs") {
      requirePlain(slug, "tabs", field);

      return field.tabs.flatMap((tab) => {
        if ("name" in tab && tab.name) {
          throw refusal(slug, `tab "${tab.name}" has a name`);
        }
        requirePlain(slug, "tab", tab);

        return openContainers(slug, tab.fields);
      });
    }
    if (isContainer(field) && !("name" in field && field.name)) {
      requirePlain(slug, field.type, field);

      return openContainers(slug, field.fields);
    }

    return [field];
  });
}

/** The fields of a page or of a group by their names, in their order. A field that would get lost stops the start. */
export function namedFields(slug: string, fields: Field[]): Map<string, Field> {
  const opened = openContainers(slug, fields).map(withoutPosition);
  const named = new Map(opened.flatMap((field) => ("name" in field && field.name ? [[field.name, field] as const] : [])));

  if (named.size !== opened.length) {
    throw refusal(slug, "a field has no name or shares it with another");
  }

  return named;
}
