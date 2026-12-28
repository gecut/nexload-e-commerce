import assert from "node:assert/strict";
import test from "node:test";

/** The runtime keys of each subpath entry, captured before the nexload-way move. They must not change. */
const expectedKeys = {
  "@repo/contracts": [
    "apiContract",
    "cmsOperations",
    "notificationOutboxEventSchema",
    "outboxEventSchema",
    "searchOutboxEventSchema"
  ],
  "@repo/contracts/address-bounds": ["addressBounds"],
  "@repo/contracts/api": ["apiContract"],
  "@repo/contracts/api/client": ["browserApiContract"],
  "@repo/contracts/cache-tags": ["CACHE_TAGS"],
  "@repo/contracts/cms": [
    "addressOutputSchema",
    "addressProjectionSchema",
    "articleCardProjectionSchema",
    "articleCategoryProjectionSchema",
    "articleDetailProjectionSchema",
    "brandProjectionSchema",
    "cartProjectionSchema",
    "cartQuoteSchema",
    "categoryProjectionSchema",
    "checkoutPreviewSchema",
    "cmsOperations",
    "commerceOperationErrors",
    "contactChannelProjectionSchema",
    "defaultHomePage",
    "homeSectionProjectionSchema",
    "mediaProjectionSchema",
    "notificationOutboxEventSchema",
    "notificationProjectionSchema",
    "orderDetailSchema",
    "orderReceiptSchema",
    "orderReturnSchema",
    "orderSummarySchema",
    "outboxEventSchema",
    "paymentRejectionReasonSchema",
    "paymentResultOutcomeSchema",
    "paymentResultOutcomes",
    "pricingSnapshotSchema",
    "productCardSchema",
    "productPricingTierProjectionSchema",
    "productVariantProjectionSchema",
    "ratingSummarySchema",
    "returnOptionsSchema",
    "reviewProjectionSchema",
    "searchOutboxEventSchema",
    "skippedCartItemSchema",
    "staffOrderActions",
    "staffOrderViewSchema",
    "staffReturnActions",
    "staffReturnViewSchema",
    "storefrontFacetsSchema",
    "tagProjectionSchema",
    "variantPricingTierProjectionSchema"
  ],
  "@repo/contracts/custom-orders": [
    "createCustomOrderInputSchema",
    "customOrderCatalogSchema",
    "customOrderConflictSchema",
    "customOrderCustomerActions",
    "customOrderDetailSchema",
    "customOrderPaymentPurposeSchema",
    "customOrderQuoteSchema",
    "customOrderStaffViewSchema",
    "customOrderSummarySchema",
    "customOrdersApiContract",
    "customOrdersCmsContract",
    "isShippingMethodOffered",
    "quoteCustomOrder",
    "resolveProvinceCode",
    "shippingCost",
    "staffCustomOrderActions"
  ],
  "@repo/contracts/refund-destination": ["refundDestinationInputSchema", "refundHolderNameBounds"],
  "@repo/contracts/payment-descriptors": ["zibalDescriptor"],
  "@repo/contracts/product-pricing": ["activeSale", "quoteVariantPricing", "saleDiscountPercent"],
  "@repo/contracts/return-labels": [
    "orderReturnBounds",
    "returnReasonLabels",
    "returnReasons",
    "returnStatusLabels",
    "returnStatuses"
  ],
  "@repo/contracts/sms-templates": ["smsTemplates"],
} as const;

test("every subpath entry exports the same runtime names", async () => {
  for (const [specifier, keys] of Object.entries(expectedKeys)) {
    const entry = await import(specifier) as Record<string, unknown>;

    assert.deepEqual(Object.keys(entry).sort(), [...keys], specifier);
  }
});
