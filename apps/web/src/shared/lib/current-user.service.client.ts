"use client";

import { ORPCError } from "@orpc/client";

import { browserApi } from "./api.adapter.client";
import { singleFlight } from "./single-flight.util";
import { visitorHint } from "./visitor-hint.util";

/**
 * The signed-in visitor, from `auth.me`; rejects when signed out. Calls made while one is in flight
 * share it, so the header, the wishlist hearts and a double-run effect cost one request together.
 * A visitor who never signed in gets the same answer without a request.
 */
export const fetchCurrentUser = singleFlight(async () => {
  if (!visitorHint(document.cookie).session) throw new ORPCError("UNAUTHORIZED");

  return browserApi.auth.me({});
});
