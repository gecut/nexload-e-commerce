"use client";

import { browserApi } from "./api.adapter.client";
import { singleFlight } from "./single-flight.util";

/**
 * The signed-in visitor, from `auth.me`; rejects when signed out. Calls made while one is in flight
 * share it, so the header, the wishlist hearts and a double-run effect cost one request together.
 */
export const fetchCurrentUser = singleFlight(() => browserApi.auth.me({}));
