import type { Payload, ServerProps } from "payload";

import { currentCmsLogger, panelRead, type SearchableCollection, searchWhere } from "@/shared/lib";

/** `count` is null when the count failed, so that nobody reads a failure as "nothing found". */
export type FoundCount = { collection: SearchableCollection; count: null | number };

/** In the order of the results. */
const searchedCollections: readonly SearchableCollection[] = [
  "orders",
  "custom-orders",
  "order-returns",
  "customers",
  "inquiries",
];

/**
 * The names and codes of a failure and of its causes, such as `["Error", "error 57014"]`. The error itself must not
 * reach the log: the message of a failed query holds its parameters, and here they are the name or the number that
 * was typed.
 */
function errorKinds(failure: unknown): string[] {
  const kinds: string[] = [];

  for (let error = failure; error instanceof Error && kinds.length < 5; error = error.cause) {
    kinds.push("code" in error && typeof error.code === "string" ? `${error.name} ${error.code}` : error.name);
  }

  return kinds;
}

/**
 * How many orders, custom orders, returns, customers and messages match a typed text, for the collections that the person may
 * read. The lists search with the same `searchWhere`, so the numbers are those of the lists. Empty when the text has
 * no word to search. Failed counts write one log line together.
 */
export async function findEverywhere(
  payload: Payload,
  user: ServerProps["user"],
  permissions: ServerProps["permissions"],
  text: string,
): Promise<FoundCount[]> {
  if (!user) return [];

  // The permission comes first: `payload.count` throws `Forbidden` for a collection that the person may not read.
  const searches = searchedCollections.flatMap((collection) => {
    const where = permissions?.collections?.[collection]?.read ? searchWhere(collection, text) : null;

    return where ? [{ collection, where }] : [];
  });
  const results = await Promise.allSettled(searches.map(async ({ collection, where }) => (
    panelRead({ payload, user }, (req) => payload.count({ collection, overrideAccess: false, req, where }))
  )));
  const firstFailure = results.find((result) => result.status === "rejected");

  if (firstFailure) {
    currentCmsLogger("start-page").warn(
      {
        errorKinds: errorKinds(firstFailure.reason),
        event: "admin.search.failed",
        failedCollections: searches
          .filter((_, index) => results[index]?.status === "rejected")
          .map(({ collection }) => collection),
        outcome: "failure",
      },
      "Start page search failed",
    );
  }

  return searches.map(({ collection }, index) => {
    const result = results[index];

    return { collection, count: result?.status === "fulfilled" ? result.value.totalDocs : null };
  });
}
