import type { Config } from "@/generated/payload-types";

/** `waiting`: staff can act now. `ongoing`: the workshop, the post or a conversation comes first. */
export type QueueStage = "ongoing" | "waiting";

export type QueueCollection = "custom-orders" | "inquiries" | "order-refunds" | "order-returns" | "orders" | "reviews";

export type WorkQueue = {
  [Slug in QueueCollection]: {
    /** For readers and tests only: what hides the row from an employee is the read permission. */
    adminOnly?: true;
    collection: Slug;
    stage: QueueStage;
    status: NonNullable<Config["collections"][Slug]["status"]>;
    title: string;
  };
}[QueueCollection];

/** Stands beside the question mark when a count is null, in the menu and on the start page. */
export const COUNT_FAILED = "تعداد خوانده نشد. فهرست را باز کنید.";

/** The only list of waiting and ongoing work, in the order in which staff see it. */
export const workQueues: readonly WorkQueue[] = [
  {
    adminOnly: true,
    collection: "order-refunds",
    stage: "waiting",
    status: "pending",
    title: "بازگشت وجه در انتظار واریز",
  },
  { collection: "orders", stage: "waiting", status: "paid", title: "سفارش تازه" },
  { collection: "orders", stage: "waiting", status: "processing", title: "سفارش در حال آماده‌سازی" },
  { collection: "custom-orders", stage: "waiting", status: "deposit-paid", title: "سفارش اختصاصی تازه" },
  { collection: "custom-orders", stage: "waiting", status: "design-review", title: "طرح در حال بررسی" },
  { collection: "custom-orders", stage: "waiting", status: "ready-to-ship", title: "سفارش اختصاصی آماده ارسال" },
  { collection: "order-returns", stage: "waiting", status: "pending", title: "درخواست بازگرداندن کالا" },
  { collection: "order-returns", stage: "waiting", status: "approved", title: "بازگرداندن کالا در انتظار بستن" },
  { collection: "inquiries", stage: "waiting", status: "new", title: "پیام تازه" },
  { collection: "reviews", stage: "waiting", status: "pending", title: "نظر تازه" },
  { collection: "custom-orders", stage: "ongoing", status: "in-production", title: "سفارش اختصاصی در حال تولید" },
  { collection: "orders", stage: "ongoing", status: "shipped", title: "سفارش در راه" },
  { collection: "custom-orders", stage: "ongoing", status: "shipped", title: "سفارش اختصاصی در راه" },
  { collection: "inquiries", stage: "ongoing", status: "in-review", title: "پیام در حال بررسی" },
];
