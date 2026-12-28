/** The start page has no collection, so its name and its address have their home here. */
export const START_PAGE_LABEL = "شروع کار";
export const START_PAGE_PATH = "/admin";

/** The lists that support opens every day. The menu shows them above its groups, in this order. */
export const dailyCollections = [
  "orders",
  "custom-orders",
  "order-returns",
  "reviews",
  "inquiries",
  "products",
  "customers",
] as const;
