import type { ReturnReason } from "@repo/contracts/return-labels";

import type { Notice } from "@/shared/lib";

import type { OrderDetail, OrderReturn } from "./_api.types";

export type ReturnRequest = {
  description: string;
  orderItemId: OrderReturn["item"]["id"];
  quantity: number;
  reason: ReturnReason;
};

export type ReturnIds = ReadonlyArray<OrderReturn["id"]>;

/** A request that was sent and got no answer, with the requests the order listed before it. */
export type UnansweredReturn = {
  knownReturnIds: ReturnIds;
  request: ReturnRequest;
};

/** What the order gives the form of one request. */
export type ReturnFormContext = {
  /** The requests the page lists now. */
  knownReturnIds: ReturnIds;
  /** Reads the choices again; the refusal says why. True while something is left to ask for. */
  onOutdated: (refusal: string) => Promise<boolean>;
  /** Runs before the form is ready again, so the page never offers the request that was just sent. */
  onSent: () => Promise<void>;
  /** Kept by the owner of the form: closing the form must not forget a request that may have arrived. */
  onUnanswered: (unanswered: null | UnansweredReturn) => void;
  orderId: OrderDetail["id"];
  unanswered: null | UnansweredReturn;
};

/**
 * What a press on the send button leads to. `sent`: the shop has the request. `closed`: nothing is left to ask for, and
 * the order says why. `open`: the form stays as it is.
 */
export type ReturnSendResult = "closed" | "open" | "sent";

/** One chosen photo. `ready` is null while the browser still makes it small enough. */
export type ReturnPhoto = {
  id: number;
  ready: null | { file: File; previewUrl: string };
};

export type ReturnPhotos = {
  add: (picked: readonly File[]) => void;
  /** Another photo still fits. */
  canAdd: boolean;
  /** Why a picked file was left out. */
  notice: Notice | null;
  photos: ReturnPhoto[];
  remove: (id: number) => void;
};
