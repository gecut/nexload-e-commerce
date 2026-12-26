import type { Field } from "payload";

const joinPath = (parentPath: string, name: string | undefined) => (
  [parentPath, name].filter(Boolean).join(".")
);

/**
 * Rebuilds a field tree. `visit` gets a container before its children, and the children of the field it returns are
 * walked. A container without a name (a row, a collapsible, tabs) has the path of its parent; a named tab adds its
 * name to the path of its fields. No entity has a `blocks` field, so blocks are not walked.
 */
export function mapFields(
  fields: Field[],
  visit: (field: Field, path: string) => Field,
  parentPath = "",
): Field[] {
  return fields.map((field) => {
    const path = joinPath(parentPath, "name" in field ? field.name : undefined);
    const visited = visit(field, path);

    if (visited.type === "tabs") {
      return {
        ...visited,
        tabs: visited.tabs.map((tab) => ({
          ...tab,
          fields: mapFields(tab.fields, visit, joinPath(path, "name" in tab ? tab.name : undefined)),
        })),
      } as Field;
    }
    if ("fields" in visited) {
      return { ...visited, fields: mapFields(visited.fields, visit, path) } as Field;
    }

    return visited;
  });
}
