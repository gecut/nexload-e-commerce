import { relationId } from "@/shared/lib";

type CategoryNode = { id: number; parent?: number | { id: number } | null };

/** The categories themselves and all levels below them. */
export function withDescendants(rootIds: number[], categories: CategoryNode[]): Set<number> {
  const children = Map.groupBy(categories, ({ parent }) => (parent ? relationId(parent) : null));
  // A set visits what is added while it is walked, and takes no category twice.
  const found = new Set(rootIds);

  for (const id of found) {
    for (const child of children.get(id) ?? []) found.add(child.id);
  }

  return found;
}
