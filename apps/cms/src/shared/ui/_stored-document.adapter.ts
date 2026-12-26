import type { TypeWithID } from "payload";

/** An entry as it is stored now, in the shape in which its form holds it. */
export async function readStoredDocument(collectionSlug: string, id: number | string): Promise<TypeWithID & { updatedAt?: string }> {
  const response = await fetch(`/api/${collectionSlug}/${id}?depth=0`, { credentials: "include" });

  if (!response.ok) throw new Error(`${collectionSlug} ${id} not read: ${response.status}`);

  return await response.json() as TypeWithID & { updatedAt?: string };
}
