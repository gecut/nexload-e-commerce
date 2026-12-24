/** The two steps that a normal order and a custom order share: the button, and the short message after it. */
export const sharedSteps = {
  delivered: { done: "تحویل ثبت شد.", label: "ثبت تحویل" },
  shipped: { done: "ارسال ثبت شد.", label: "ثبت ارسال" },
} as const;

/** What a person reads after a deed that both kinds of order have. */
export const sharedDeedTexts = {
  cancelConflict: "لغو نشد. یا وضعیت سفارش عوض شده، یا پرداخت مشتری در حال بررسی است.",
  cancelled: "سفارش لغو شد.",
  codeSaved: "کد رهگیری ذخیره شد.",
} as const;
