import { ORPCError } from "@orpc/client";
import { match, P } from "ts-pattern";

import type { PurchaseVariant } from "./_purchase-state.util";

/** What the page knows of the visitor's back-in-stock requests. Unknown and failed are their own states, never «no request». */
export type StockAlerts =
  | { kind: "failed" }
  | { kind: "guest" }
  | { kind: "loading" }
  | { kind: "not-offered" }
  | { kind: "ready"; variantIds: ReadonlySet<PurchaseVariant["id"]> };

/**
 * The request of one variant: `idle` can be asked, `waiting` is asked and can be cancelled. `not-offered`: the shop said
 * no after the page was drawn.
 */
export type StockAlertView = "checking" | "failed" | "idle" | "not-offered" | "waiting";

export function stockAlertView(alerts: StockAlerts, variantId: PurchaseVariant["id"]): StockAlertView {
  return match(alerts)
    .with({ kind: "loading" }, () => "checking" as const)
    .with({ kind: "failed" }, () => "failed" as const)
    .with({ kind: "not-offered" }, () => "not-offered" as const)
    .with({ kind: "guest" }, () => "idle" as const)
    .with({ kind: "ready" }, ({ variantIds }) => (variantIds.has(variantId) ? "waiting" as const : "idle" as const))
    .exhaustive();
}

export type StockAlertRefusal = "in-stock" | "not-offered" | "too-many";

/** Why the shop refused the request, or null for any other failure. The API sends one text for all three reasons. */
export function stockAlertRefusal(error: unknown): null | StockAlertRefusal {
  if (!(error instanceof ORPCError) || error.code !== "CONFLICT") return null;

  return match(error.data as unknown)
    .with({ reason: "in-stock" }, () => "in-stock" as const)
    .with({ reason: "not-offered" }, () => "not-offered" as const)
    .with({ reason: "too-many" }, () => "too-many" as const)
    // Open input: the body of an error response. An unknown reason keeps the text of the API.
    .otherwise(() => null);
}

export function stockAlertRefusalText(refusal: StockAlertRefusal): string {
  return match(refusal)
    .with("in-stock", () => "این مدل همین حالا موجود است و می‌توانید آن را بخرید. اگر دکمه خرید را نمی‌بینید، صفحه را دوباره باز کنید.")
    .with("not-offered", () => "فعلاً نمی‌توانیم با پیامک خبر بدهیم، پس درخواستی ثبت نشد.")
    .with("too-many", () => "بیشترین تعداد درخواست را ثبت کرده‌اید. اول یکی از درخواست‌های قبلی را لغو کنید.")
    .exhaustive();
}

const notReserved = "این درخواست، کالا را برای شما رزرو نمی‌کند.";

/** What the shop promises in each state, and what it does not. An unread state promises nothing about a request of before. */
export function stockAlertExplanation(view: StockAlertView): string {
  return match(view)
    .with(P.union("checking", "idle"), () => `وقتی این مدل موجود شد، پیامک می‌فرستیم. ${notReserved}`)
    .with("failed", () => "ارتباط با فروشگاه برقرار نشد و نمی‌دانیم برای این مدل درخواستی دارید یا نه.")
    .with("not-offered", (refusal) => stockAlertRefusalText(refusal))
    .with("waiting", () => `درخواست شما ثبت است؛ با موجود شدن، پیامک می‌فرستیم. ${notReserved}`)
    .exhaustive();
}
