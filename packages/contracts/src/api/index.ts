import { oc } from "@orpc/contract";
import {
  addressEntity,
  cartItemEntity,
  contactInquiryInputSchema,
  discountEntity,
  notificationEntity,
  orderBounds,
  orderEntity,
  paymentRefundEntity,
  productEntity,
  productVariantEntity,
  refundProjectionSchema,
  reviewEntity,
  shippingMethodEntity,
  supplierInquiryInputSchema,
  customerEntity as userEntity
} from "@repo/schema";
import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import { z } from "zod";

import {
  addressOutputSchema,
  addressProjectionSchema,
  articleCardProjectionSchema,
  articleDetailProjectionSchema,
  cartProjectionSchema,
  cartQuoteSchema,
  categoryProjectionSchema,
  checkoutPreviewSchema,
  notificationProjectionSchema,
  orderDetailSchema,
  orderSummarySchema,
  productCardSchema,
  productVariantProjectionSchema,
  ratingSummarySchema,
  reviewProjectionSchema,
  skippedCartItemSchema,
  tagProjectionSchema
} from "../cms";
import { refundDestinationInputSchema } from "../refunds/refund-destination";

const pageInput = z.object({
  page: z.coerce.number().int()
    .positive()
    .default(1),
  pageSize: z.coerce.number().int()
    .min(1)
    .max(100)
    .default(24),
});

/**
 * The public reviews page input. It matches the cms `reviews.listForProduct`
 * bounds (max 20, default 10), so a valid public request is never rejected by
 * the cms call it forwards to.
 */
const reviewsPageInput = pageInput.extend({
  pageSize: z.coerce.number().int()
    .min(1)
    .max(20)
    .default(10),
});

const emptyInput = z.object({});

/** The login output field that lists the guest cart lines the merge skipped; absent when none was skipped. */
const loginCartOutput = { skippedCartItems: z.array(skippedCartItemSchema).optional(), };

const auth = {
  loginWithPassword: oc.route({ method: "POST", path: "/auth/password/login", })
    .input(z.object({
      password: z.string().min(8)
        .max(128),
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      requiresProfileCompletion: z.boolean(),
      ...loginCartOutput,
      userId: userEntity.idSchema,
    })),
  me: oc.route({ method: "GET", path: "/auth/me", })
    .input(emptyInput)
    .output(z.object({
      displayName: z.string().trim()
        .min(1)
        .nullable(),
      id: userEntity.idSchema,
      phone: z.string().trim()
        .min(1),
      requiresProfileCompletion: z.boolean(),
    })),
  requestOtp: oc.route({ method: "POST", path: "/auth/otp/request", })
    .input(z.object({
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      challengeToken: z.string().min(1),
      expiresAt: z.iso.datetime(),
    })),
  requestPasswordReset: oc.route({ method: "POST", path: "/auth/password/reset/request", })
    .input(z.object({
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      challengeToken: z.string().min(1),
      expiresAt: z.iso.datetime(),
    })),
  resetPassword: oc.route({ method: "POST", path: "/auth/password/reset", })
    .input(z.object({
      challengeToken: z.string().min(1),
      code: z.string().regex(/^\d{6}$/u),
      password: z.string().min(8)
        .max(128),
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      requiresProfileCompletion: z.boolean(),
      ...loginCartOutput,
      userId: userEntity.idSchema,
    })),
  signOut: oc.route({ method: "POST", path: "/auth/sign-out", })
    .input(emptyInput)
    .output(z.object({ success: z.literal(true), })),
  verifyOtp: oc.route({ method: "POST", path: "/auth/otp/verify", })
    .input(z.object({
      challengeToken: z.string().min(1),
      code: z.string().regex(/^\d{6}$/u),
      phone: z.string().trim()
        .min(1)
        .max(32),
    }))
    .output(z.object({
      isNewCustomer: z.boolean(),
      requiresProfileCompletion: z.boolean(),
      ...loginCartOutput,
      userId: userEntity.idSchema,
    })),
};

const catalog = {
  detail: oc.route({ method: "GET", path: "/catalog/products/{slug}", })
    .input(z.object({ slug: productEntity.fields.slug.schema, }))
    .output(productCardSchema.extend({
      categories: z.array(categoryProjectionSchema),
      description: productEntity.fields.description.schema,
      gallery: z.array(z.object({
        alt: z.string(),
        height: z.number().nullable(),
        id: z.union([
          z.string(),
          z.number()
        ]),
        url: z.url(),
        width: z.number().nullable(),
      })),
      tags: z.array(tagProjectionSchema),
      variants: z.array(productVariantProjectionSchema),
    })),
  listing: oc.route({ method: "GET", path: "/catalog/products", })
    .input(pageInput.extend({
      category: z.string().optional(),
      maximumPrice: z.number().int()
        .nonnegative()
        .optional(),
      minimumPrice: z.number().int()
        .nonnegative()
        .optional(),
      query: z.string().trim()
        .max(200)
        .optional(),
      sort: z.enum([
        "newest",
        "price-asc",
        "price-desc"
      ]).default("newest"),
      tags: z.array(z.string()).max(20)
        .default([]),
    }))
    .output(z.object({
      items: z.array(productCardSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
};

const content = {
  getArticle: oc.route({ method: "GET", path: "/content/articles/{slug}", })
    .input(z.object({ slug: articleEntity.fields.slug.schema, }))
    .output(articleDetailProjectionSchema),
  listArticles: oc.route({ method: "GET", path: "/content/articles", })
    .input(pageInput.extend({
      categorySlug: articleCategoryEntity.fields.slug.schema.optional(),
      query: z.string().trim()
        .max(200)
        .optional(),
    }))
    .output(z.object({
      items: z.array(articleCardProjectionSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
};

const profileNameInputSchema = z.object({
  firstName: z.string().trim()
    .min(1)
    .max(100),
  lastName: z.string().trim()
    .min(1)
    .max(100),
});

const profileNameOutputSchema = z.object({
  customerId: userEntity.idSchema,
  fullName: z.string().trim()
    .min(1),
});

const customers = {
  completeProfile: oc.route({ method: "POST", path: "/customers/profile", })
    .input(profileNameInputSchema)
    .output(profileNameOutputSchema),
  createAddress: oc.route({ method: "POST", path: "/customers/addresses", })
    .input(addressProjectionSchema.omit({ id: true, isDefault: true, }))
    .output(addressOutputSchema),
  listAddresses: oc.route({ method: "GET", path: "/customers/addresses", })
    .input(emptyInput)
    .output(z.array(addressOutputSchema)),
  removeAddress: oc.route({ method: "DELETE", path: "/customers/addresses/{addressId}", })
    .input(z.object({ addressId: addressEntity.idSchema, }))
    .output(z.object({ removed: z.literal(true), })),
  setDefaultAddress: oc.route({
    method: "POST",
    path: "/customers/addresses/{addressId}/default",
  })
    .input(z.object({ addressId: addressEntity.idSchema, }))
    .output(z.object({ addressId: addressEntity.idSchema, })),
  updateAddress: oc.route({ method: "PATCH", path: "/customers/addresses/{addressId}", })
    .input(addressProjectionSchema.omit({ id: true, isDefault: true, }).partial()
      .extend({ addressId: addressEntity.idSchema, }))
    .output(addressOutputSchema),
  updateProfile: oc.route({ method: "PATCH", path: "/customers/profile", })
    .input(profileNameInputSchema)
    .output(profileNameOutputSchema),
};

const inquiries = {
  submitContact: oc.route({ method: "POST", path: "/inquiries/contact", })
    .input(contactInquiryInputSchema)
    .output(z.object({
      inquiryId: z.union([
        z.string(),
        z.number()
      ]),
      received: z.literal(true),
    })),
  submitSupplierApplication: oc.route({ method: "POST", path: "/inquiries/supplier", })
    .input(supplierInquiryInputSchema)
    .output(z.object({
      inquiryId: z.union([
        z.string(),
        z.number()
      ]),
      received: z.literal(true),
    })),
};

const cart = {
  clear: oc.route({ method: "DELETE", path: "/cart", })
    .input(emptyInput)
    .output(cartProjectionSchema),
  get: oc.route({ method: "GET", path: "/cart", })
    .input(emptyInput)
    .output(cartProjectionSchema),
  quote: oc.route({ method: "POST", path: "/cart/quote", })
    .input(z.object({ discountCode: discountEntity.fields.code.schema.optional(), }))
    .output(cartQuoteSchema),
  removeItem: oc.route({ method: "DELETE", path: "/cart/items/{itemId}", })
    .input(z.object({ itemId: cartItemEntity.idSchema, }))
    .output(cartProjectionSchema),
  setItem: oc.route({ method: "PUT", path: "/cart/items/{variantId}", })
    .input(z.object({
      quantity: cartItemEntity.fields.quantity.schema,
      variantId: productVariantEntity.idSchema,
    }))
    .output(cartProjectionSchema),
};

const wishlist = {
  list: oc.route({ method: "GET", path: "/wishlist", })
    .input(emptyInput)
    .output(z.array(productCardSchema)),
  toggle: oc.route({ method: "PUT", path: "/wishlist/{productId}", })
    .input(z.object({ productId: productEntity.idSchema, }))
    .output(z.object({ wished: z.boolean(), })),
};

const checkout = {
  placeOrder: oc.route({ method: "POST", path: "/checkout/orders", })
    .input(z.object({
      addressId: addressEntity.idSchema,
      discountCode: discountEntity.fields.code.schema.optional(),
      idempotencyKey: z.uuid(),
      shippingMethodId: shippingMethodEntity.idSchema,
    }))
    .output(orderSummarySchema),
  preview: oc.route({ method: "POST", path: "/checkout/preview", })
    .input(z.object({
      /** Absent: the default address, else the newest. */
      addressId: addressEntity.idSchema.optional(),
      discountCode: discountEntity.fields.code.schema.optional(),
      shippingMethodId: shippingMethodEntity.idSchema.optional(),
    }))
    .output(checkoutPreviewSchema),
};

const orders = {
  cancel: oc.route({ method: "POST", path: "/orders/{orderId}/cancel", })
    .input(z.object({
      orderId: orderEntity.idSchema,
      reason: z.string().trim()
        .min(1)
        .max(orderBounds.cancellationReason.maxLength),
    }))
    .output(orderSummarySchema),
  detail: oc.route({ method: "GET", path: "/orders/{orderId}", })
    .input(z.object({ orderId: orderEntity.idSchema, }))
    .output(orderDetailSchema),
  list: oc.route({ method: "GET", path: "/orders", })
    .input(pageInput)
    .output(z.object({
      items: z.array(orderSummarySchema),
      page: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
  submitRefundDestination: oc.route({ method: "POST", path: "/orders/{orderId}/refunds/{refundId}/destination", })
    .input(refundDestinationInputSchema.extend({
      orderId: orderEntity.idSchema,
      refundId: paymentRefundEntity.idSchema,
    }))
    .output(refundProjectionSchema),
};

const notifications = {
  list: oc.route({ method: "GET", path: "/notifications", })
    .input(pageInput)
    .output(z.object({
      items: z.array(notificationProjectionSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
  markAllRead: oc.route({ method: "POST", path: "/notifications/read-all", })
    .input(emptyInput)
    .output(z.object({
      updatedCount: z.number().int()
        .nonnegative(),
    })),
  markRead: oc.route({ method: "POST", path: "/notifications/{notificationId}/read", })
    .input(z.object({ notificationId: notificationEntity.idSchema, }))
    .output(notificationProjectionSchema),
  unreadCount: oc.route({ method: "GET", path: "/notifications/unread-count", })
    .input(emptyInput)
    .output(z.object({
      count: z.number().int()
        .nonnegative(),
    })),
};

const payments = {
  createAttempt: oc.route({ method: "POST", path: "/payments/attempts", })
    .input(z.object({
      idempotencyKey: z.uuid(),
      orderId: orderEntity.idSchema,
    }))
    .output(z.object({
      amount: z.number().int()
        .safe()
        .nonnegative(),
      attemptId: z.union([
        z.string(),
        z.number()
      ]),
      redirectUrl: z.url(),
    })),
};

const reviews = {
  list: oc.route({ method: "GET", path: "/products/{productId}/reviews", })
    .input(reviewsPageInput.extend({ productId: productEntity.idSchema, }))
    .output(z.object({
      items: z.array(reviewProjectionSchema),
      page: z.number().int()
        .positive(),
      rating: ratingSummarySchema.nullable(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
  submit: oc.route({ method: "POST", path: "/products/{productId}/reviews", })
    .input(z.object({
      body: reviewEntity.fields.body.schema,
      productId: productEntity.idSchema,
      rating: reviewEntity.fields.rating.schema,
      title: reviewEntity.fields.title.schema.optional(),
    }))
    .output(reviewProjectionSchema),
};

export const apiContract = oc
  .errors({
    BAD_REQUEST: { message: "درخواست ارسال‌شده نامعتبر است.", },
    CONFLICT: { message: "درخواست با وضعیت فعلی سازگار نیست.", },
    FORBIDDEN: { message: "اجازه انجام این عملیات را ندارید.", },
    INTERNAL_SERVER_ERROR: { message: "خطای پیش‌بینی‌نشده‌ای رخ داد.", },
    NOT_FOUND: { message: "مورد درخواستی پیدا نشد.", },
    RATE_LIMITED: { message: "تعداد درخواست‌ها بیش از حد مجاز است.", },
    SMS_DELIVERY_FAILED: { message: "ارسال پیامک ممکن نشد. کمی بعد دوباره تلاش کنید.", status: 503, },
    UNAUTHORIZED: { message: "ابتدا وارد حساب کاربری شوید.", },
  })
  .router({
    auth,
    cart,
    catalog,
    checkout,
    content,
    customers,
    inquiries,
    notifications,
    orders,
    payments,
    reviews,
    wishlist,
  });

export type ApiContract = typeof apiContract;
