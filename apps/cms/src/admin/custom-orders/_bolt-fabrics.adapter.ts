type FabricSummary = {
  boltLengthCm: number;
  id: number | string;
  title: string;
};

/** The chosen fabrics, or the reason why they are not there. */
export type FabricRead = { fabrics: FabricSummary[]; kind: "read" } | { kind: "failed" } | { kind: "loading" };

/** Reads the bolt of every chosen fabric. The answer says that it failed, whatever the reason was. */
export async function readFabrics(ids: string[]): Promise<FabricRead> {
  const params = new URLSearchParams({ depth: "0", limit: "100" });

  for (const [index, id] of ids.entries()) {
    params.set(`where[id][in][${index}]`, id);
  }

  try {
    const response = await fetch(`/api/fabrics?${params.toString()}`, { credentials: "include" });
    const { docs } = (await response.json()) as { docs?: FabricSummary[] };

    return response.ok && Array.isArray(docs) ? { fabrics: docs, kind: "read" } : { kind: "failed" };
  } catch {
    // The API of the CMS logs its own failure; the panel only says that there is no result.
    return { kind: "failed" };
  }
}
