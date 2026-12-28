/** The life of one return request. The CMS changes it; the panel, the contracts and the customer pages read it. */
export const returnStatuses = ["pending", "approved", "rejected", "closed"] as const;

export type ReturnStatus = (typeof returnStatuses)[number];

/** Why a customer sends an item back. The shop chooses in its settings which of them it accepts. */
export const returnReasons = ["defect", "wrong-item", "size", "change-of-mind"] as const;

export type ReturnReason = (typeof returnReasons)[number];

/** The word staff and the customer read for each status of a request. */
export const returnStatusLabels = {
  pending: "در انتظار بررسی",
  approved: "تأییدشده",
  rejected: "ردشده",
  closed: "بسته‌شده",
} as const satisfies Record<ReturnStatus, string>;

/** The word staff and the customer read for each reason. */
export const returnReasonLabels = {
  defect: "عیب کالا",
  "wrong-item": "ارسال کالای اشتباه",
  size: "نامناسب بودن اندازه",
  "change-of-mind": "انصراف از خرید",
} as const satisfies Record<ReturnReason, string>;

/** The limits of a request; the entity, the contracts and the upload form use the same constants. */
export const orderReturnBounds = {
  description: { minLength: 1, maxLength: 1_000, },
  outcome: { minLength: 1, maxLength: 1_000, },
  photoBytes: 5 * 1_024 * 1_024,
  photos: 3,
  staffReply: { minLength: 1, maxLength: 1_000, },
} as const;
