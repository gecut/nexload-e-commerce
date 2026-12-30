"use client";

import { ORPCError } from "@orpc/client";

import { browserApi } from "./api.adapter.client";
import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";
import { singleFlight } from "./single-flight.util";
import { visitorHint } from "./visitor-hint.util";

const newFlight = () => singleFlight(async () => {
  if (!visitorHint(document.cookie).session) throw new ORPCError("UNAUTHORIZED");

  return browserApi.auth.me({});
});

let flight = newFlight();

if (typeof window !== "undefined") {
  const startAgain = () => {
    flight = newFlight();
  };

  // Every reader imports this file first, so it hears of the change before they read again.
  window.addEventListener(signedInEvent, startAgain);
  window.addEventListener(signedOutEvent, startAgain);
}

/**
 * The signed-in visitor, from `auth.me`; rejects when signed out. Calls made while one is in flight
 * share it, so the header, the wishlist hearts and a double-run effect cost one request together.
 * After a sign-in or a sign-out nobody joins a call from before it: that one tells who was there.
 * A visitor who never signed in gets the same answer without a request.
 */
export const fetchCurrentUser = () => flight();
