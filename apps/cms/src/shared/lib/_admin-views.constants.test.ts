import type { Field, GlobalConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { formOutline, pagesOf } from "../../../test/admin-form";
import { sdkCollections } from "../../../test/sdk-collections";
import configPromise from "../../payload.config";
import { adminGlobalViews, adminViews } from "./_admin-views.constants";
import { adminPresentationPlugin } from "./admin-presentation-plugin.config";

const config = await configPromise;
const { adminOf, collection, fieldOf, fieldsOf } = pagesOf(config);

test("every screen of the menu has an entry and every visible field is placed once", () => {
  // `applyFormView` stops the load of the config for a missing or a doubled field, so the import above proves that half.
  const collectionsWithoutForm = config.collections
    .map(({ slug }) => slug)
    .filter((slug) => !adminViews[slug]?.form)
    .sort();

  assert.deepEqual(collectionsWithoutForm, [
    "auth-challenges",
    "outbox-events",
    "payload-jobs",
    "payload-kv",
    "payload-locked-documents",
    "payload-migrations",
    "payload-preferences",
    "return-photos",
    "sms-dispatch-keys",
  ]);
  assert.deepEqual(
    config.globals.map(({ slug }) => slug).filter((slug) => !adminGlobalViews[slug]),
    ["payload-jobs-stats"],
  );
});

test("every entry belongs to a screen", () => {
  const collections = new Set<string>(config.collections.map(({ slug }) => slug));
  const globals = new Set<string>(config.globals.map(({ slug }) => slug));

  assert.deepEqual(Object.keys(adminViews).filter((slug) => !collections.has(slug)), []);
  assert.deepEqual(Object.keys(adminGlobalViews).filter((slug) => !globals.has(slug)), []);
});

test("a global whose entry forgets a field stops the load", async () => {
  const collections = await sdkCollections();
  const demo: GlobalConfig = { fields: [{ name: "a", type: "text" }, { name: "b", type: "text" }], slug: "demo" };

  adminGlobalViews.demo = ["a"];
  try {
    assert.throws(
      () => adminPresentationPlugin({ collections, globals: [demo] } as unknown as Parameters<typeof adminPresentationPlugin>[0]),
      { message: 'admin view "demo": field "b" is not placed' },
    );
  } finally {
    delete adminGlobalViews.demo;
  }
});

// Appendix A of the design.
const outlines = {
  notifications: [
    { sidebar: ["type", "readAt", "createdAt"] },
    "title",
    "body",
    "customer",
    ["order", "customOrder"],
    { "اطلاعات فنی": ["actionUrl", "routeKey", "eventKey", "metadata"] },
  ],
  "payment-attempts": [
    { sidebar: ["status", "submittedAt", "reviewedBy", "reviewedAt"] },
    "reviewActions",
    "invoice",
    "method",
    { methodSnapshot: ["type", "title", "adjustmentPercent"] },
    { baseAmount: ["amount", "unit"] },
    { adjustmentAmount: ["amount", "unit"] },
    { payableAmount: ["amount", "unit"] },
    { destinationCard: ["number", "holderName", "bankName"] },
    "trackingCode",
    "payerCardLast4",
    "paidAtClaimed",
    "rejectReason",
    "failureCode",
    {
      "اطلاعات فنی": [
        "idempotencyKey",
        "idempotencyScope",
        "authority",
        "redirect",
        "providerRef",
        "expiresAt",
        "overdueNotifiedAt",
      ],
    },
  ],
  "payment-events": [
    { sidebar: ["dispatchedAt", "tries"] },
    "name",
    "invoice",
    "lastError",
    { "اطلاعات فنی": ["payload"] },
  ],
  "payment-invoices": [
    { sidebar: ["status", "paidAt", "expiresAt"] },
    "refundAction",
    { ref: ["type", "refId"] },
    "owner",
    { amount: ["amount", "unit"] },
    "items",
    { paidAmount: ["amount", "unit"] },
    { refundedAmount: ["amount", "unit"] },
    "paidAttempt",
    { delivery: ["status", "deliveredAt", "invoiceNumber"] },
  ],
  // No row and no section: the fields of the package look for each other at the top of the page.
  "payment-methods": [
    { sidebar: ["isEnabled", "mode", "sortOrder"] },
    "title",
    "type",
    "logo",
    "adjustmentPercent",
    { minAmount: ["amount", "unit"] },
    { maxAmount: ["amount", "unit"] },
    "credentialsInput",
    "hasCredentials",
    "cards",
    "reviewDeadlineHours",
  ],
  "payment-refunds": [
    { sidebar: ["status", "kind", "recordedBy"] },
    "invoice",
    "attempt",
    { amount: ["amount", "unit"] },
    { baseAmount: ["amount", "unit"] },
    "reason",
    "items",
    { "اطلاعات فنی": ["providerData"] },
  ],
  "payment-settlements": ["attempt", "invoice", "payment", "kind", "amount"],
  "payment-tasks": [
    { sidebar: ["status", "tries", "runAfter", "claimedAt"] },
    "retryAction",
    "kind",
    "attempt",
    "lastError",
    { "اطلاعات فنی": ["payload", "result"] },
  ],
  "payment-verifications": [
    { sidebar: ["outcome", "receivedAt"] },
    "attempt",
    "provider",
    { verifiedAmount: ["amount", "unit"] },
    "refNumber",
    "cardMasked",
    { "اطلاعات فنی": ["authority", "providerData", "successKey"] },
  ],
  "service-accounts": [{ sidebar: ["active"] }, "name", "identifier", "scopes"],
  "shipping-methods": [
    { sidebar: ["active", "sortOrder"] },
    { معرفی: ["title", ["code", "provider"], "description", "deliveryEstimate"] },
    { هزینه: [["price", "freeAbove"], "paymentMode"] },
    {
      "محدودیت‌ها": [
        "availableIn",
        "provinces",
        ["minimumOrderAmount", "maximumOrderAmount"],
        "minimumItemCount",
      ],
    },
    { "پیگیری مرسوله": ["trackingUrlTemplate"] },
  ],
  "sms-messages": [
    { sidebar: ["status", "tries", "sentAt"] },
    "retryAction",
    "receptor",
    "template",
    "lastError",
    "provider",
    "providerType",
    {
      "اطلاعات فنی": [
        "tokens",
        "sensitive",
        "mode",
        "heldTries",
        "claims",
        "nextAttemptAt",
        "claimedAt",
        "expiresAt",
        "providerMessageId",
        "providerData",
      ],
    },
  ],
  "sms-providers": [{ sidebar: ["isActive"] }, "title", "type", "sender", "credentialsInput", "hasCredentials"],
  staff: [{ sidebar: ["role", "status"] }, "loginNote", ["firstName", "lastName"], "username"],
};

const legalPage = [["title", "updatedOn"], "content", "seoTitle", "seoDescription"];
const event = (name: string) => ({ [name]: ["enabled"] });

const globalOutlines = {
  "commerce-policy": [
    { cancellation: ["customerCancelUntil"] },
    {
      returns: [
        "enabled",
        ["windowDays", "windowStartsAt"],
        "acceptedReasons",
        "excludedCategories",
        "conditionText",
      ],
    },
    { shipping: ["freeShippingThreshold"] },
    { reviews: ["buyersOnly", "approvalRequired"] },
    { cart: ["maxQuantityPerLine"] },
    { inventory: ["lowStockThreshold"] },
  ],
  "contact-channels": ["channels", "bannerText"],
  "custom-order-settings": [
    "quantityTiers",
    "fullBoltDiscountBasisPoints",
    { بیعانه: [["depositRateBasisPoints", "depositTimeoutHours"]] },
    { "فایل طرح": [["allowedFileExtensions", "maxFileSizeMb"]] },
  ],
  "home-page": ["sections", "bannerImage"],
  "legal-pages": [
    { "قوانین و مقررات": [{ terms: legalPage }] },
    { "حریم خصوصی": [{ privacy: legalPage }] },
    { "بازگرداندن کالا": [{ returns: legalPage }] },
  ],
  navigation: ["items"],
  "sms-settings": [
    { sidebar: ["enabled"] },
    { "گیرنده‌ها": ["adminPhones", "dailyLimitPerPhone"] },
    { "اعتبار و پیامک آزمایشی": ["smsCredit", "smsTestSend"] },
    {
      events: [
        "orderPlaced",
        "paymentConfirmed",
        "orderProcessing",
        "orderShipped",
        "orderDelivered",
        "orderCancelled",
        "orderExpired",
        "paymentNotAccepted",
        "refundIssued",
        "customOrderDepositPaid",
        "customOrderBalanceReady",
        "customOrderShipped",
        "returnApproved",
        "returnRejected",
        "backInStock",
        "adminNewOrder",
        "adminOrderCancelled",
        "adminRefundRequired",
        "adminNewReturn",
        "adminSmsFailing",
        "adminNewInquiry",
        "adminLowStock",
      ].map(event),
    },
  ],
  "store-settings": [
    { فروشگاه: ["storeName"] },
    { سفارش: [["orderNumberPrefix", "paymentTimeoutMinutes"]] },
    { tax: ["enabled", "rateBasisPoints", "pricesIncludeTax"] },
    { productPage: ["purchaseNotes", "careGuide"] },
    { trust: ["enamadId", "enamadCode", "samandehiId", "samandehiCode"] },
  ],
};

const without = (fields: Field[], names: string[]) => (
  fields.filter((field) => !("name" in field && names.includes(field.name)))
);

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    // Payload adds the email and the fields of an API key by itself, after the entries.
    const fields = without(collection(slug).fields, ["email", "enableAPIKey", "apiKey", "hasAPIKey"]);

    assert.deepEqual(formOutline(fields), expected);
  });
}

for (const [slug, expected] of Object.entries(globalOutlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    const page = config.globals.find((candidate) => candidate.slug === slug);

    assert.ok(page);
    assert.deepEqual(formOutline(without(page.fields as Field[], ["_status", "updatedAt", "createdAt"])), expected);
  });
}

// Appendix B. Without `search`, Payload searches the title.
const lists: Record<string, { columns: string[]; search?: string[]; sort?: string; tabs?: string[] }> = {
  notifications: { columns: ["title", "type", "customer", "readAt", "createdAt"], sort: "-createdAt" },
  "payment-attempts": {
    columns: ["id", "status", "methodSnapshot.title", "payableAmount.amount", "createdAt"],
    search: ["trackingCode"],
    tabs: ["paid", "failed"],
  },
  "payment-events": { columns: ["name", "invoice", "dispatchedAt", "tries"] },
  "payment-invoices": {
    columns: ["id", "status", "owner", "amount.amount", "createdAt"],
    tabs: ["open", "paid", "refunded"],
  },
  "payment-methods": { columns: ["title", "isEnabled", "type", "mode"], sort: "sortOrder" },
  "payment-refunds": { columns: ["id", "status", "amount.amount", "kind", "createdAt"] },
  "payment-settlements": { columns: ["id", "kind", "invoice", "amount", "createdAt"] },
  "payment-tasks": { columns: ["id", "status", "kind", "updatedAt", "tries"] },
  "payment-verifications": { columns: ["id", "outcome", "provider", "receivedAt"], search: ["refNumber"] },
  "service-accounts": { columns: ["name", "active", "identifier", "updatedAt"] },
  "shipping-methods": {
    columns: ["title", "active", "price", "freeAbove"],
    search: ["title", "code"],
    sort: "sortOrder",
  },
  "sms-messages": {
    columns: ["receptor", "status", "template", "createdAt", "tries"],
    sort: "-createdAt",
    tabs: ["queued", "sent", "failed"],
  },
  "sms-providers": { columns: ["title", "isActive", "type"] },
  staff: { columns: ["fullName", "status", "role"], search: ["firstName", "lastName"], sort: "lastName" },
};

type StatusTabs = { clientProps: { tabs: { label: string; value: string }[] }; path: string };

for (const [slug, { columns, search, sort, tabs }] of Object.entries(lists)) {
  test(`the list of ${slug} has the columns, the search, the sort and the tabs of the design`, () => {
    const { admin, defaultSort } = collection(slug);
    const above = (admin?.components?.beforeListTable ?? []) as unknown as StatusTabs[];

    assert.deepEqual(admin?.defaultColumns, columns);
    assert.deepEqual(admin.listSearchableFields, search);
    assert.equal(defaultSort, sort);
    assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
    // Nothing else stands above the table: the English filter buttons of the packages are gone.
    assert.deepEqual(
      above.map(({ clientProps, path }) => ({ path, tabs: clientProps.tabs.map(({ value }) => value) })),
      tabs ? [{ path: "@/admin/lists/status-tabs.comp.client#StatusTabs", tabs }] : [],
    );
  });
}

test("the limit of the low stock can be set, with the words of the copy file", () => {
  assert.equal(fieldOf("commerce-policy", "inventory.lowStockThreshold").label, "از چه تعدادی «رو به پایان» است؟");
  assert.equal(
    adminOf("commerce-policy", "inventory.lowStockThreshold")?.description,
    "مدلی که موجودی آن به این عدد یا کمتر برسد، در «شروع کار» دیده می‌شود. اگر پیامک آن در «تنظیمات پیامک» روشن باشد، برای مدیر هم پیامک می‌رود. این عدد چیزی را در سایت عوض نمی‌کند.",
  );
});

test("a setting without an effect is stored, but stands nowhere in the panel", () => {
  const removed = [
    ["commerce-policy", "cancellation.reasonRequired"],
    ["commerce-policy", "reviews.storeReviewsEnabled"],
    ["commerce-policy", "cart.cartLifetimeDays"],
    ["store-settings", "defaultSeoTitle"],
    ["store-settings", "defaultSeoDescription"],
    ["sms-settings", "credit"],
  ] as const;

  for (const [slug, name] of removed) {
    for (const option of ["disabled", "disableListColumn", "disableListFilter", "hidden"]) {
      assert.equal(adminOf(slug, name)?.[option], true, `${slug}.${name} ${option}`);
    }
  }
});

test("the mobile of a colleague stands at the top level, where Payload finds it, and in no search", () => {
  assert.equal(collection("staff").fields.filter((field) => "name" in field && field.name === "username").length, 1);
  assert.ok(!collection("staff").admin?.defaultColumns?.includes("username"));
  assert.ok(!collection("staff").admin?.listSearchableFields?.includes("username"));
});

test("the sealed keys stay out of sight", () => {
  for (const [slug, name] of [
    ["payment-methods", "sealedCredentials"],
    ["sms-providers", "sealedCredentials"],
    ["payment-attempts", "authorityKey"],
  ] as const) {
    assert.equal(adminOf(slug, name)?.hidden, true, `${slug}.${name}`);
  }
});

test("the buttons of the packages keep the conditions of the packages", () => {
  const shows = (slug: string, name: string, data: object) => {
    const condition = adminOf(slug, name)?.condition as (data: object) => boolean;

    return condition(data);
  };
  const receipt = { methodSnapshot: { type: "card-to-card" }, status: "awaiting-review" };

  // No gateway of the shop can pay back, so the package never shows this one.
  assert.equal(shows("payment-invoices", "refundAction", { status: "paid" }), false);
  assert.equal(shows("payment-attempts", "reviewActions", receipt), true);
  assert.equal(shows("payment-attempts", "reviewActions", { ...receipt, status: "paid" }), false);
  assert.equal(shows("payment-tasks", "retryAction", { status: "failed" }), true);
  assert.equal(shows("payment-tasks", "retryAction", { status: "pending" }), false);
  assert.equal(shows("sms-messages", "retryAction", { status: "failed" }), true);
  assert.equal(shows("sms-messages", "retryAction", { sensitive: true, status: "failed" }), false);
});

test("nobody types when a customer got or saw a message", () => {
  for (const name of ["createdAt", "readAt"]) {
    assert.equal(adminOf("notifications", name)?.readOnly, true, name);
    assert.equal(fieldOf("notifications", name).index, true, name);
  }
});

test("a legal page has no heading of its own under its tab", () => {
  for (const name of ["terms", "privacy", "returns"]) {
    assert.equal(fieldsOf("legal-pages").get(name)?.type, "group");
    assert.equal(fieldOf("legal-pages", name).label, false, name);
  }
});
