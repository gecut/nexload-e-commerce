import {
  addressEntity,
  addressSnapshotSchema,
  cartItemEntity,
  categoryEntity,
  contactInquiryInputSchema,
  createAddressInput,
  discountEntity,
  discountEvaluationResultSchema,
  inquiryEntity,
  mediaEntity,
  notificationEntity,
  notificationRouteKeySchema,
  notificationTypeSchema,
  orderBounds,
  orderCustomerActions,
  orderEntity,
  orderEventEntity,
  orderItemEntity,
  pageEntity,
  paymentAttemptEntity,
  paymentEntity,
  paymentRefundEntity,
  paymentRejectionReasonSchema,
  pricingSnapshotFields,
  productEntity,
  productVariantEntity,
  refundProjectionSchema,
  reviewEntity,
  shippingMethodEntity,
  submitReviewInput,
  supplierInquiryInputSchema,
  tagEntity,
  updateAddressInput,
  customerEntity as userEntity,
  variantPricingTierFields
} from "@repo/schema";
import { staffEntity } from "@repo/schema/auth/staff";
import { shippingPaymentModes, shippingProviders } from "@repo/schema/checkout/shipping-method";
import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import { faqEntity } from "@repo/schema/content/faq";
import { legalPageFields, legalPageKeys } from "@repo/schema/content/legal-pages";
import { smsSendResultKindSchema } from "@repo/schema/notifications/sms-template";
import { z } from "zod";

import { defineCMSOperations, operation } from "@nexload-sdk/payload-operations/contract";

import { refundDestinationInputSchema } from "../refunds/refund-destination";

export { type PaymentRejectionReason, paymentRejectionReasonSchema } from "@repo/schema";

/**
 * The `outcome` query value of the API -> web `/payment/result` redirect: the API writes it, the web reads it.
 * A callback that cannot be tied to a payment at all is reported as `error`.
 */
export const paymentResultOutcomes = ["succeeded", "failed", "cancelled", "rejected", "pending", "error"] as const;

export const paymentResultOutcomeSchema = z.enum(paymentResultOutcomes);

export type PaymentResultOutcome = z.infer<typeof paymentResultOutcomeSchema>;

const page = z.number().int()
  .positive()
  .default(1);
const pageSize = z.number().int()
  .min(1)
  .max(100)
  .default(24);
const money = z.number().int()
  .nonnegative();
/** A gateway callback names its attempt by provider and the provider's reference. */
const verificationReferenceInput = z.object({
  provider: z.string().trim()
    .min(1),
  providerReference: z.string().min(1),
});
const canonicalPhone = z.string().regex(/^\+989\d{9}$/u);
/**
 * A stored postal code: ten ASCII digits, as the address field normalizes it. Restated because the schema owner
 * (`postalCodeField`) normalizes with a one-way transform, which `z.encodeAsync` cannot run on an output.
 */
const canonicalPostalCode = z.string().regex(/^\d{10}$/u);

export const variantPricingTierProjectionSchema = z.object({
  discountBasisPoints: variantPricingTierFields.discountBasisPoints.schema,
  minimumQuantity: variantPricingTierFields.minimumQuantity.schema,
});

export const productPricingTierProjectionSchema = variantPricingTierProjectionSchema.extend({
  unitPrice: z.number().int()
    .nonnegative(),
});

export const pricingSnapshotSchema = z.object({
  baseUnitPrice: pricingSnapshotFields.baseUnitPrice.schema,
  effectiveUnitPrice: pricingSnapshotFields.effectiveUnitPrice.schema,
  discountBasisPoints: pricingSnapshotFields.discountBasisPoints.schema.optional(),
  minimumQuantity: pricingSnapshotFields.minimumQuantity.schema.optional(),
  source: pricingSnapshotFields.source.schema,
});

export const commerceOperationErrors = {
  BAD_REQUEST: { message: "درخواست ارسال‌شده نامعتبر است.", status: 400, },
  CONFLICT: { message: "درخواست با وضعیت فعلی سازگار نیست.", status: 409, },
  FORBIDDEN: { message: "اجازه انجام این عملیات را ندارید.", status: 403, },
  NOT_FOUND: { message: "مورد درخواستی پیدا نشد.", status: 404, },
  RATE_LIMITED: { message: "تعداد درخواست‌ها بیش از حد مجاز است.", status: 429, },
  UNAUTHORIZED: { message: "ابتدا وارد حساب کاربری شوید.", status: 401, },
} as const;

export const mediaProjectionSchema = z.object({
  alt: mediaEntity.fields.alt.schema,
  cardUrl: z.url()
    .nullable()
    .optional(),
  height: z.number().int()
    .positive()
    .nullable(),
  id: mediaEntity.idSchema,
  largeUrl: z.url()
    .nullable()
    .optional(),
  thumbnailUrl: z.url()
    .nullable()
    .optional(),
  url: z.url(),
  width: z.number().int()
    .positive()
    .nullable(),
});

export const articleCategoryProjectionSchema = z.object({
  description: articleCategoryEntity.fields.description.schema,
  id: articleCategoryEntity.idSchema,
  slug: articleCategoryEntity.fields.slug.schema,
  title: articleCategoryEntity.fields.title.schema,
});

export const articleCardProjectionSchema = z.object({
  category: articleCategoryProjectionSchema,
  excerpt: articleEntity.fields.excerpt.schema,
  featuredImage: mediaProjectionSchema.nullable(),
  id: articleEntity.idSchema,
  publishedAt: articleEntity.fields.publishedAt.schema,
  slug: articleEntity.fields.slug.schema,
  title: articleEntity.fields.title.schema,
});

export const articleDetailProjectionSchema = articleCardProjectionSchema.extend({
  author: z.object({
    displayName: z.string().trim()
      .min(1),
    id: staffEntity.idSchema,
  }).nullable(),
  content: articleEntity.fields.content.schema,
  seoDescription: articleEntity.fields.seoDescription.schema,
  seoTitle: articleEntity.fields.seoTitle.schema,
});

const navigationItemSchema = z.object({
  label: z.string().min(1),
  newTab: z.boolean(),
  url: z.string().min(1),
});

const trustBadgeSchema = z.object({
  code: z.string().min(1),
  id: z.string().min(1),
}).nullable();

const legalPageKeySchema = z.enum(legalPageKeys);

/** The public rating of a product: the approved-review average and count, `null` without approved reviews. */
export const ratingSummarySchema = z.object({
  average: z.number().min(1)
    .max(5),
  count: z.number().int()
    .positive(),
});

export const productCardSchema = z.object({
  hasTierPricing: z.boolean(),
  id: productEntity.idSchema,
  image: mediaProjectionSchema.nullable(),
  maximumPrice: money,
  minimumPrice: money,
  minimumTierPrice: money.nullable(),
  rating: ratingSummarySchema.nullable(),
  slug: productEntity.fields.slug.schema,
  title: productEntity.fields.title.schema,
});

export const categoryProjectionSchema = z.object({
  description: categoryEntity.fields.description.schema,
  id: categoryEntity.idSchema,
  image: mediaProjectionSchema.nullable(),
  slug: categoryEntity.fields.slug.schema,
  title: categoryEntity.fields.title.schema,
});

export const tagProjectionSchema = z.object({
  id: tagEntity.idSchema,
  slug: tagEntity.fields.slug.schema,
  title: tagEntity.fields.title.schema,
});

export const productVariantProjectionSchema = z.object({
  active: productVariantEntity.fields.active.schema,
  compareAtPrice: productVariantEntity.fields.compareAtPrice.schema.optional(),
  id: productVariantEntity.idSchema,
  price: money,
  pricingTiers: z.array(productPricingTierProjectionSchema),
  sku: productVariantEntity.fields.sku.schema,
  stockQuantity: productVariantEntity.fields.stockQuantity.schema,
  title: productVariantEntity.fields.title.schema,
});

export const addressProjectionSchema = z.object({
  recipientFirstName: addressSnapshotSchema.shape.recipientFirstName.optional(),
  recipientLastName: addressSnapshotSchema.shape.recipientLastName.optional(),
  recipientPhone: addressSnapshotSchema.shape.recipientPhone.optional(),
  addressLine: addressSnapshotSchema.shape.addressLine.optional(),
  plaque: addressSnapshotSchema.shape.plaque.optional(),
  unit: addressSnapshotSchema.shape.unit.optional(),
  receiverName: z.string().trim()
    .min(1),
  phone: addressSnapshotSchema.shape.recipientPhone,
  fullAddress: z.string().trim()
    .min(1),
  province: addressSnapshotSchema.shape.province,
  city: addressSnapshotSchema.shape.city,
  postalCode: addressSnapshotSchema.shape.postalCode,
  id: addressEntity.idSchema,
  isDefault: addressEntity.fields.isDefault.schema,
  label: addressEntity.fields.label.schema,
});

/**
 * A stored address as an operation returns it. The input schema normalizes the
 * phone and postal code with one-way transforms, which `z.encodeAsync` cannot
 * run, so the output checks the canonical stored form instead.
 */
export const addressOutputSchema = addressProjectionSchema.extend({
  recipientPhone: canonicalPhone.optional(),
  phone: canonicalPhone,
  postalCode: canonicalPostalCode,
});

export const cartProjectionSchema = z.object({
  id: z.string().min(1),
  items: z.array(z.object({
    appliedTier: variantPricingTierProjectionSchema.nullable(),
    baseUnitPrice: money,
    id: cartItemEntity.idSchema,
    lineTotal: money,
    nextTier: variantPricingTierProjectionSchema.nullable(),
    pricingSource: pricingSnapshotSchema.shape.source,
    product: productCardSchema.pick({
      id: true,
      image: true,
      slug: true,
      title: true,
    }),
    quantity: cartItemEntity.fields.quantity.schema,
    savingsAmount: money,
    unitPrice: money,
    variant: productVariantProjectionSchema.pick({
      id: true,
      sku: true,
      title: true,
    }),
  })),
  subtotal: money,
});

/** A guest cart line that a merge dropped or reduced. */
export const skippedCartItemSchema = z.object({
  reason: z.enum(["inactive", "out-of-stock", "quantity-reduced", "unpublished"]),
  title: z.string().min(1),
  variantId: productVariantEntity.idSchema,
});

export type SkippedCartItem = z.infer<typeof skippedCartItemSchema>;

export const cartQuoteSchema = cartProjectionSchema.extend({
  discountedSubtotal: money,
  discountResult: discountEvaluationResultSchema,
  eligibleSubtotal: money,
});

/**
 * The checkout state for one cart, address, method and code. With no address
 * the lists are empty, both selected ids are null and shipping is 0.
 */
export const checkoutPreviewSchema = z.object({
  addresses: z.array(addressOutputSchema),
  availableShippingMethods: z.array(z.object({
    deliveryEstimate: shippingMethodEntity.fields.deliveryEstimate.schema,
    description: shippingMethodEntity.fields.description.schema,
    /** How much more to spend for free shipping; null when the method offers none. */
    freeShippingGap: money.nullable(),
    id: shippingMethodEntity.idSchema,
    paymentMode: shippingMethodEntity.fields.paymentMode.schema,
    /** The shipping this order would pay with the method. */
    price: money,
    provider: shippingMethodEntity.fields.provider.schema,
    title: shippingMethodEntity.fields.title.schema,
  })),
  discountAmount: money,
  discountedSubtotal: money,
  discountResult: discountEvaluationResultSchema,
  finalAmount: money,
  selectedAddressId: addressEntity.idSchema.nullable(),
  selectedShippingMethodId: shippingMethodEntity.idSchema.nullable(),
  shippingAmount: money,
  subtotal: money,
  taxAmount: money,
  taxIncludedInPrices: z.boolean(),
});

/**
 * A shipment tracking code; `orders.transition` and `orders.setTrackingCode` share it. The bounds come from
 * `orderBounds`, but the schema is restated: `orderEntity.fields.trackingCode.schema` is the nullable form, which
 * turns blank input into null with a one-way transform (not codec-safe), and its type does not expose the
 * required, non-nullable branch these inputs need.
 */
const trackingCodeSchema = z.string().trim()
  .min(orderBounds.trackingCode.minLength)
  .max(orderBounds.trackingCode.maxLength)
  .regex(orderBounds.trackingCode.pattern);

/** Payload's `createdAt` timestamp: restated because it is not an entity field. */
const isoTimestamp = z.iso.datetime();

export const orderSummarySchema = z.object({
  availableActions: z.array(z.enum(orderCustomerActions)),
  // Restated as output types: `createdAt` is Payload's timestamp, not an entity field, and the server writes `number`.
  createdAt: isoTimestamp,
  finalAmount: money,
  id: orderEntity.idSchema,
  number: z.string().min(1),
  status: orderEntity.fields.status.schema,
});

export const orderDetailSchema = orderSummarySchema.extend({
  address: addressOutputSchema.omit({ id: true, isDefault: true, label: true, }),
  discountAmount: money,
  discountSnapshot: orderEntity.fields.discountSnapshot.schema,
  items: z.array(z.object({
    id: orderItemEntity.idSchema,
    lineTotal: money,
    pricingSnapshot: pricingSnapshotSchema,
    productSnapshot: orderItemEntity.fields.productSnapshot.schema,
    quantity: orderItemEntity.fields.quantity.schema,
    unitPrice: money,
  })),
  refunds: z.array(refundProjectionSchema),
  shippingAmount: money,
  /** The shipping method as the order recorded it; an order placed before providers existed has null ones. */
  shippingMethod: z.object({
    deliveryEstimate: z.string(),
    paymentMode: z.enum(shippingPaymentModes).nullable(),
    provider: z.enum(shippingProviders).nullable(),
    title: z.string(),
  }),
  subtotal: money,
  taxAmount: money,
  taxIncludedInPrices: z.boolean(),
  trackingCode: z.string().nullable(),
  trackingUrl: z.url().nullable(),
});

/** The order moves a staff member may make; `cancel` stands for the `cancelled` target. */
export const staffOrderActions = [
  "processing",
  "shipped",
  "delivered",
  "cancel"
] as const;

/** The staff view of one order: its moves, its event history and, for an admin, its refunds. */
export const staffOrderViewSchema = z.object({
  actions: z.array(z.enum(staffOrderActions)),
  events: z.array(z.object({
    // Restated: the entity text schema trims with a one-way transform, which `z.encodeAsync` rejects.
    actorName: z.string(),
    actorType: orderEventEntity.fields.actorType.schema,
    // Restated as an output type: `createdAt` is Payload's timestamp, not an entity field.
    createdAt: isoTimestamp,
    metadata: orderEventEntity.fields.metadata.schema,
    type: orderEventEntity.fields.type.schema,
  })),
  order: orderSummarySchema.extend({ trackingCode: z.string().nullable(), }),
  refunds: z.array(refundProjectionSchema.extend({
    /**
     * The transfer destination, only for an admin and a pending refund. Restated as plain strings: the
     * destination field schemas carry one-way transforms, which `z.encodeAsync` rejects.
     */
    destination: z.object({
      cardNumber: z.string().nullable(),
      holderName: z.string().nullable(),
      sheba: z.string().nullable(),
    }).nullable(),
  })),
  trackingRequired: z.boolean(),
});

export const reviewProjectionSchema = z.object({
  body: reviewEntity.fields.body.schema,
  id: reviewEntity.idSchema,
  rating: reviewEntity.fields.rating.schema,
  reviewer: z.object({
    displayName: z.string().trim()
      .min(1)
      .nullable(),
    id: userEntity.idSchema,
  }),
  title: reviewEntity.fields.title.schema,
  verifiedPurchase: reviewEntity.fields.verifiedPurchase.schema,
});

export const notificationProjectionSchema = z.object({
  actionUrl: notificationEntity.fields.actionUrl.schema.nullable(),
  body: notificationEntity.fields.body.schema,
  createdAt: isoTimestamp,
  id: notificationEntity.idSchema,
  orderId: orderEntity.idSchema.nullable(),
  readAt: notificationEntity.fields.readAt.schema.nullable(),
  // Null for notifications created before routeKey existed.
  routeKey: notificationRouteKeySchema.nullable(),
  title: notificationEntity.fields.title.schema,
  type: notificationTypeSchema,
});

export const cmsOperations = defineCMSOperations({
  auth: {
    authenticatePassword: operation({
      errors: commerceOperationErrors,
      input: z.object({
        password: z.string().min(8)
          .max(128),
        phone: z.string().trim()
          .min(1),
      }),
      output: z.object({
        displayName: z.string().trim()
          .min(1)
          .nullable(),
        phone: canonicalPhone,
        profileComplete: z.boolean(),
        sessionVersion: userEntity.fields.sessionVersion.schema,
        userId: userEntity.idSchema,
      }),
    }),
    requestOtp: operation({
      errors: commerceOperationErrors,
      input: z.object({
        phone: z.string().trim()
          .min(1),
        purpose: z.enum([
          "login",
          "set-password"
        ]),
      }),
      output: z.object({
        challengeToken: z.string().min(1),
        delivery: z.enum([
          "failed",
          "sent",
          "skipped"
        ]),
        expiresAt: z.iso.datetime(),
      }),
    }),
    revokeSessions: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, }),
      output: z.object({
        sessionVersion: userEntity.fields.sessionVersion.schema,
      }),
    }),
    setPassword: operation({
      errors: commerceOperationErrors,
      input: z.object({
        password: z.string().min(8)
          .max(128),
        verificationToken: z.string().min(1),
      }),
      output: z.object({
        sessionVersion: userEntity.fields.sessionVersion.schema,
        userId: userEntity.idSchema,
      }),
    }),
    verifyOtp: operation({
      errors: commerceOperationErrors,
      input: z.object({
        challengeToken: z.string().min(1),
        code: z.string().regex(/^\d{6}$/u),
        phone: z.string().trim()
          .min(1),
      }),
      output: z.object({
        displayName: z.string().trim()
          .min(1)
          .nullable(),
        isNewCustomer: z.boolean(),
        phone: canonicalPhone,
        profileComplete: z.boolean(),
        sessionVersion: userEntity.fields.sessionVersion.schema,
        userId: userEntity.idSchema,
        verificationToken: z.string().min(1),
      }),
    }),
  },
  carts: {
    clear: operation({
      errors: commerceOperationErrors,
      input: z.object({
        anonymousSessionId: z.string().min(1)
          .optional(),
        customerId: userEntity.idSchema.optional(),
      }),
      output: cartProjectionSchema,
    }),
    get: operation({
      errors: commerceOperationErrors,
      input: z.object({
        anonymousSessionId: z.string().min(1)
          .optional(),
        customerId: userEntity.idSchema.optional(),
      }),
      output: cartProjectionSchema,
    }),
    merge: operation({
      errors: commerceOperationErrors,
      input: z.object({
        anonymousSessionId: z.string().min(1),
        customerId: userEntity.idSchema,
      }),
      output: cartProjectionSchema.extend({ skippedItems: z.array(skippedCartItemSchema), }),
    }),
    quote: operation({
      errors: commerceOperationErrors,
      input: z.object({
        anonymousSessionId: z.string().min(1)
          .optional(),
        customerId: userEntity.idSchema.optional(),
        discountCode: discountEntity.fields.code.schema.optional(),
      }),
      output: cartQuoteSchema,
    }),
    removeItem: operation({
      errors: commerceOperationErrors,
      input: z.object({
        anonymousSessionId: z.string().min(1)
          .optional(),
        customerId: userEntity.idSchema.optional(),
        itemId: cartItemEntity.idSchema,
      }),
      output: cartProjectionSchema,
    }),
    setItem: operation({
      errors: commerceOperationErrors,
      input: z.object({
        anonymousSessionId: z.string().min(1)
          .optional(),
        customerId: userEntity.idSchema.optional(),
        quantity: cartItemEntity.fields.quantity.schema,
        variantId: productVariantEntity.idSchema,
      }),
      output: cartProjectionSchema,
    }),
  },
  catalog: {
    createProductQuick: operation({
      errors: commerceOperationErrors,
      input: z.object({
        categoryIds: z.array(z.number().int()
          .positive()).min(1)
          .max(20),
        mediaIds: z.array(z.number().int()
          .positive()).max(20)
          .optional(),
        sku: productVariantEntity.fields.sku.schema,
        slug: productEntity.fields.slug.schema.optional(),
        slugLock: productEntity.fields.slugLock.schema.optional(),
        stockQuantity: productVariantEntity.fields.stockQuantity.schema,
        tagIds: z.array(z.number().int()
          .positive()).max(20)
          .optional(),
        price: money,
        title: productEntity.fields.title.schema,
      }),
      output: z.object({
        productId: productEntity.idSchema,
        status: z.literal("draft"),
        variantId: productVariantEntity.idSchema,
      }),
    }),
    getProductPage: operation({
      errors: commerceOperationErrors,
      input: z.object({ slug: productEntity.fields.slug.schema, }),
      output: productCardSchema.extend({
        categories: z.array(categoryProjectionSchema),
        description: productEntity.fields.description.schema,
        gallery: z.array(mediaProjectionSchema),
        tags: z.array(tagProjectionSchema),
        variants: z.array(productVariantProjectionSchema),
      }),
    }),
    listStorefrontFacets: operation({
      input: z.object({}),
      output: z.object({
        categories: z.array(categoryProjectionSchema),
        priceRange: z.object({
          maximumPrice: money,
          minimumPrice: money,
        }).nullable(),
        tags: z.array(tagProjectionSchema),
      }),
    }),
    listStorefrontProducts: operation({
      input: z.object({
        category: categoryEntity.fields.slug.schema.optional(),
        maximumPrice: money.optional(),
        minimumPrice: money.optional(),
        page,
        pageSize,
        query: z.string().trim()
          .max(200)
          .optional(),
        sort: z.enum([
          "newest",
          "price-asc",
          "price-desc"
        ]).default("newest"),
        tags: z.array(z.string().min(1)).max(20)
          .default([]),
      }),
      output: z.object({
        items: z.array(productCardSchema),
        page: z.number().int()
          .positive(),
        pageSize: z.number().int()
          .positive(),
        totalItems: z.number().int()
          .nonnegative(),
        totalPages: z.number().int()
          .nonnegative(),
      }),
    }),
    publishProduct: operation({
      errors: commerceOperationErrors,
      input: z.object({ productId: productEntity.idSchema, }),
      output: z.object({
        productId: productEntity.idSchema,
        status: z.literal("published"),
      }),
    }),
  },
  checkout: {
    placeOrder: operation({
      errors: commerceOperationErrors,
      input: z.object({
        addressId: addressEntity.idSchema,
        customerId: userEntity.idSchema,
        discountCode: discountEntity.fields.code.schema.optional(),
        idempotencyKey: z.uuid(),
        shippingMethodId: shippingMethodEntity.idSchema,
      }),
      output: orderSummarySchema,
    }),
    preview: operation({
      errors: commerceOperationErrors,
      input: z.object({
        /** Absent: the default address, else the newest. */
        addressId: addressEntity.idSchema.optional(),
        customerId: userEntity.idSchema,
        discountCode: discountEntity.fields.code.schema.optional(),
        shippingMethodId: shippingMethodEntity.idSchema.optional(),
      }),
      output: checkoutPreviewSchema,
    }),
  },
  content: {
    getArticle: operation({
      errors: commerceOperationErrors,
      input: z.object({ slug: articleEntity.fields.slug.schema, }),
      output: articleDetailProjectionSchema,
    }),
    getLanding: operation({
      input: z.object({}),
      output: z.object({
        categories: z.array(categoryProjectionSchema),
        faqs: z.array(z.object({
          answer: faqEntity.fields.answer.schema,
          category: faqEntity.fields.category.schema,
          id: faqEntity.idSchema,
          question: faqEntity.fields.question.schema,
        })),
        featuredProducts: z.array(productCardSchema),
        latestArticles: z.array(articleCardProjectionSchema),
        navigation: z.array(navigationItemSchema),
        storeName: z.string().min(1),
        supportEmail: z.string().nullable(),
        supportPhone: z.string().nullable(),
      }),
    }),
    getLegalPage: operation({
      errors: commerceOperationErrors,
      input: z.object({ key: legalPageKeySchema, }),
      output: z.object({
        content: legalPageFields.content.schema,
        key: legalPageKeySchema,
        seoDescription: legalPageFields.seoDescription.schema,
        seoTitle: legalPageFields.seoTitle.schema,
        title: legalPageFields.title.schema,
        updatedOn: legalPageFields.updatedOn.schema,
      }),
    }),
    getPage: operation({
      errors: commerceOperationErrors,
      input: z.object({ slug: pageEntity.fields.slug.schema, }),
      output: z.object({
        content: pageEntity.fields.content.schema,
        seoDescription: pageEntity.fields.seoDescription.schema,
        seoTitle: pageEntity.fields.seoTitle.schema,
        slug: pageEntity.fields.slug.schema,
        title: pageEntity.fields.title.schema,
      }),
    }),
    getSiteChrome: operation({
      input: z.object({}),
      output: z.object({
        categories: z.array(categoryProjectionSchema.pick({ id: true, slug: true, title: true, })),
        legalLinks: z.array(z.object({
          key: legalPageKeySchema,
          title: legalPageFields.title.schema,
        })),
        navigation: z.array(navigationItemSchema),
        storeName: z.string().min(1),
        supportEmail: z.string().nullable(),
        supportPhone: z.string().nullable(),
        trust: z.object({
          enamad: trustBadgeSchema,
          samandehi: trustBadgeSchema,
        }),
      }),
    }),
    listArticleCategories: operation({
      input: z.object({}),
      output: z.array(articleCategoryProjectionSchema),
    }),
    listArticles: operation({
      input: z.object({
        categorySlug: articleCategoryEntity.fields.slug.schema.optional(),
        page,
        pageSize,
        query: z.string().trim()
          .max(200)
          .optional(),
      }),
      output: z.object({
        items: z.array(articleCardProjectionSchema),
        page: z.number().int()
          .positive(),
        pageSize: z.number().int()
          .positive(),
        totalItems: z.number().int()
          .nonnegative(),
        totalPages: z.number().int()
          .nonnegative(),
      }),
    }),
  },
  customers: {
    completeProfile: operation({
      errors: commerceOperationErrors,
      input: z.object({
        customerId: userEntity.idSchema,
        firstName: z.string().trim()
          .min(1)
          .max(100),
        lastName: z.string().trim()
          .min(1)
          .max(100),
      }),
      output: z.object({
        customerId: userEntity.idSchema,
        fullName: z.string().trim()
          .min(1),
      }),
    }),
    createAddress: operation({
      errors: commerceOperationErrors,
      input: createAddressInput,
      output: addressOutputSchema,
    }),
    getSessionProfile: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, }),
      output: z.object({
        displayName: z.string().trim()
          .min(1)
          .nullable(),
        phone: canonicalPhone,
        profileComplete: z.boolean(),
        userId: userEntity.idSchema,
      }),
    }),
    listAddresses: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, }),
      output: z.array(addressOutputSchema),
    }),
    removeAddress: operation({
      errors: commerceOperationErrors,
      input: z.object({
        addressId: addressEntity.idSchema,
        customerId: userEntity.idSchema,
      }),
      output: z.object({ removed: z.literal(true), }),
    }),
    setDefaultAddress: operation({
      errors: commerceOperationErrors,
      input: z.object({
        addressId: addressEntity.idSchema,
        customerId: userEntity.idSchema,
      }),
      output: z.object({ addressId: addressEntity.idSchema, }),
    }),
    updateAddress: operation({
      errors: commerceOperationErrors,
      input: z.object({
        addressId: addressEntity.idSchema,
        customerId: userEntity.idSchema,
        data: updateAddressInput,
      }),
      output: addressOutputSchema,
    }),
  },
  inquiries: {
    submitContact: operation({
      errors: commerceOperationErrors,
      input: contactInquiryInputSchema,
      output: z.object({
        inquiryId: inquiryEntity.idSchema,
        received: z.literal(true),
      }),
    }),
    submitSupplierApplication: operation({
      errors: commerceOperationErrors,
      input: supplierInquiryInputSchema,
      output: z.object({
        inquiryId: inquiryEntity.idSchema,
        received: z.literal(true),
      }),
    }),
  },
  orders: {
    cancel: operation({
      errors: commerceOperationErrors,
      input: z.object({
        customerId: userEntity.idSchema,
        orderId: orderEntity.idSchema,
        reason: z.string().trim()
          .max(orderBounds.cancellationReason.maxLength)
          .optional(),
      }),
      output: orderSummarySchema,
    }),
    cancelByStaff: operation({
      errors: commerceOperationErrors,
      input: z.object({
        orderId: orderEntity.idSchema,
        reason: z.string().trim()
          .min(1)
          .max(orderBounds.cancellationReason.maxLength),
      }),
      output: orderSummarySchema,
    }),
    getForCustomer: operation({
      errors: commerceOperationErrors,
      input: z.object({
        customerId: userEntity.idSchema,
        orderId: orderEntity.idSchema,
      }),
      output: orderDetailSchema,
    }),
    getStaffView: operation({
      errors: commerceOperationErrors,
      input: z.object({ orderId: orderEntity.idSchema, }),
      output: staffOrderViewSchema,
    }),
    listForCustomer: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, page, pageSize, }),
      output: z.object({
        items: z.array(orderSummarySchema),
        page: z.number().int()
          .positive(),
        totalItems: z.number().int()
          .nonnegative(),
        totalPages: z.number().int()
          .nonnegative(),
      }),
    }),
    submitRefundDestination: operation({
      errors: commerceOperationErrors,
      input: refundDestinationInputSchema.extend({
        customerId: userEntity.idSchema,
        orderId: orderEntity.idSchema,
        refundId: paymentRefundEntity.idSchema,
      }),
      output: refundProjectionSchema,
    }),
    setTrackingCode: operation({
      errors: commerceOperationErrors,
      input: z.object({ orderId: orderEntity.idSchema, trackingCode: trackingCodeSchema, }),
      output: orderSummarySchema,
    }),
    transition: operation({
      errors: commerceOperationErrors,
      input: z.object({
        orderId: orderEntity.idSchema,
        status: z.enum([
          "processing",
          "shipped",
          "delivered"
        ]),
        trackingCode: trackingCodeSchema.optional(),
      }),
      output: orderSummarySchema,
    }),
  },
  notifications: {
    listForCustomer: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, page, pageSize, }),
      output: z.object({
        items: z.array(notificationProjectionSchema),
        page: z.number().int()
          .positive(),
        pageSize: z.number().int()
          .positive(),
        totalItems: z.number().int()
          .nonnegative(),
        totalPages: z.number().int()
          .nonnegative(),
      }),
    }),
    markAllRead: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, }),
      output: z.object({
        updatedCount: z.number().int()
          .nonnegative(),
      }),
    }),
    markRead: operation({
      errors: commerceOperationErrors,
      input: z.object({
        customerId: userEntity.idSchema,
        notificationId: notificationEntity.idSchema,
      }),
      output: notificationProjectionSchema,
    }),
    unreadCount: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, }),
      output: z.object({
        count: z.number().int()
          .nonnegative(),
      }),
    }),
  },
  payments: {
    attachGatewayToken: operation({
      errors: commerceOperationErrors,
      input: z.object({
        attemptId: paymentAttemptEntity.idSchema,
        customerId: userEntity.idSchema,
        gatewayToken: z.string().min(1),
      }),
      output: z.object({
        amount: money,
        attemptId: paymentAttemptEntity.idSchema,
        gatewayToken: z.string().min(1),
      }),
    }),
    createAttempt: operation({
      errors: commerceOperationErrors,
      input: z.object({
        customerId: userEntity.idSchema,
        idempotencyKey: z.uuid(),
        orderId: orderEntity.idSchema,
        provider: z.string().trim()
          .min(1),
      }),
      output: z.object({
        amount: money,
        attemptId: paymentAttemptEntity.idSchema,
        gatewayToken: z.string().min(1)
          .nullable(),
      }),
    }),
    listStaleVerifications: operation({
      errors: commerceOperationErrors,
      input: z.object({
        limit: z.number().int()
          .min(1)
          .max(50)
          .default(20),
      }),
      output: z.array(z.object({
        provider: z.string(),
        providerReference: z.string(),
      })),
    }),
    prepareVerification: operation({
      errors: commerceOperationErrors,
      input: verificationReferenceInput,
      output: z.object({
        amount: money.nullable(),
        decision: z.enum([
          "verify",
          "in-progress",
          "already-recorded",
          "reject"
        ]),
        orderId: orderEntity.idSchema,
        outcome: z.enum([
          "succeeded",
          "failed",
          "rejected"
        ]).nullable(),
        reason: paymentRejectionReasonSchema.nullable(),
      }),
    }),
    recordGatewayFailure: operation({
      errors: commerceOperationErrors,
      input: verificationReferenceInput,
      output: z.object({ orderId: orderEntity.idSchema, }),
    }),
    recordVerification: operation({
      errors: commerceOperationErrors,
      input: z.object({
        provider: z.string().trim()
          .min(1),
        providerData: z.record(
          z.string(), z.unknown()
        ),
        providerReference: z.string().min(1),
        verifiedAmount: money,
      }),
      output: z.object({
        orderId: orderEntity.idSchema,
        paymentId: paymentEntity.idSchema,
        status: z.enum([
          "failed",
          "succeeded"
        ]),
      }),
    }),
    rejectRefund: operation({
      errors: commerceOperationErrors,
      input: z.object({
        note: z.string().trim()
          .min(1)
          .max(500),
        refundId: paymentRefundEntity.idSchema,
      }),
      output: refundProjectionSchema,
    }),
    settleRefund: operation({
      errors: commerceOperationErrors,
      input: z.object({
        refundId: paymentRefundEntity.idSchema,
        transferReference: z.string().trim()
          .min(1)
          .max(100),
        transferredAt: z.iso.datetime(),
      }),
      output: refundProjectionSchema,
    }),
  },
  reviews: {
    listForProduct: operation({
      input: z.object({
        page,
        pageSize: z.number().int()
          .min(1)
          .max(20)
          .default(10),
        productId: productEntity.idSchema,
      }),
      output: z.object({
        items: z.array(reviewProjectionSchema),
        page: z.number().int()
          .positive(),
        rating: ratingSummarySchema.nullable(),
        totalItems: z.number().int()
          .nonnegative(),
        totalPages: z.number().int()
          .nonnegative(),
      }),
    }),
    moderate: operation({
      errors: commerceOperationErrors,
      input: z.object({
        reviewId: reviewEntity.idSchema,
        status: z.enum([
          "approved",
          "rejected"
        ]),
      }),
      output: z.object({
        reviewId: reviewEntity.idSchema,
        status: z.enum([
          "approved",
          "rejected"
        ]),
      }),
    }),
    submit: operation({
      errors: commerceOperationErrors,
      input: submitReviewInput,
      output: reviewProjectionSchema,
    }),
  },
  sms: {
    getCredit: operation({
      input: z.object({}),
      output: z.object({ credit: z.number().nullable(), }),
    }),
    sendTest: operation({
      input: z.object({ phone: canonicalPhone, }),
      output: z.object({
        result: smsSendResultKindSchema,
      }),
    }),
  },
  wishlist: {
    list: operation({
      errors: commerceOperationErrors,
      input: z.object({ customerId: userEntity.idSchema, }),
      output: z.array(productCardSchema),
    }),
    toggle: operation({
      errors: commerceOperationErrors,
      input: z.object({
        customerId: userEntity.idSchema,
        productId: productEntity.idSchema,
      }),
      output: z.object({ wished: z.boolean(), }),
    }),
  },
});

const orderEventPayloadSchema = z.object({ orderId: orderEntity.idSchema, });

const refundOutboxPayloadSchema = z.object({
  amount: money,
  orderId: orderEntity.idSchema,
  paymentId: paymentEntity.idSchema,
  refundId: paymentRefundEntity.idSchema,
});

export const notificationOutboxEventSchema = z.discriminatedUnion(
  "type", [
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.placed"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.processing"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.shipped"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.delivered"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.cancelled"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.expired"),
    }),
    z.object({
      payload: z.object({
        orderId: orderEntity.idSchema,
        paymentId: paymentEntity.idSchema,
        succeeded: z.boolean(),
      }),
      type: z.literal("payment.verified"),
    }),
    z.object({
      payload: z.object({
        orderId: orderEntity.idSchema,
        reason: paymentRejectionReasonSchema,
      }),
      type: z.literal("payment.rejected"),
    }),
    z.object({
      payload: refundOutboxPayloadSchema,
      type: z.literal("refund.opened"),
    }),
    z.object({
      payload: refundOutboxPayloadSchema,
      type: z.literal("refund.settled"),
    }),
    z.object({
      payload: z.object({ inquiryId: inquiryEntity.idSchema, }),
      type: z.literal("inquiry.submitted"),
    })
  ]
);

export const outboxEventSchema = notificationOutboxEventSchema;

export type NotificationOutboxEvent = z.infer<typeof notificationOutboxEventSchema>;
export type OutboxEvent = z.infer<typeof outboxEventSchema>;
