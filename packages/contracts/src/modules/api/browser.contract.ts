import type { ApiContract } from "./api.contract";

const procedure = (
  method: string, path: string
) => ({
  "~orpc": {
    errorMap: {},
    meta: {},
    route: { method, path, },
  },
});

/**
 * Route-only browser contract.
 *
 * This is the checked-in equivalent of oRPC's minified contract output. The
 * full validation contract remains server-only so canonical schema, Payload,
 * and editor dependencies cannot enter browser chunks.
 */
export const browserApiContract = {
  auth: {
    loginWithPassword: procedure(
      "POST", "/auth/password/login"
    ),
    me: procedure(
      "GET", "/auth/me"
    ),
    requestOtp: procedure(
      "POST", "/auth/otp/request"
    ),
    requestPasswordReset: procedure(
      "POST", "/auth/password/reset/request"
    ),
    resetPassword: procedure(
      "POST", "/auth/password/reset"
    ),
    signOut: procedure(
      "POST", "/auth/sign-out"
    ),
    verifyOtp: procedure(
      "POST", "/auth/otp/verify"
    ),
  },
  cart: {
    clear: procedure(
      "DELETE", "/cart"
    ),
    get: procedure(
      "GET", "/cart"
    ),
    quote: procedure(
      "POST", "/cart/quote"
    ),
    removeItem: procedure(
      "DELETE", "/cart/items/{itemId}"
    ),
    setItem: procedure(
      "PUT", "/cart/items/{variantId}"
    ),
  },
  catalog: {
    detail: procedure(
      "GET", "/catalog/products/{slug}"
    ),
    listing: procedure(
      "GET", "/catalog/products"
    ),
  },
  checkout: {
    placeOrder: procedure(
      "POST", "/checkout/orders"
    ),
    preview: procedure(
      "POST", "/checkout/preview"
    ),
  },
  content: {
    getArticle: procedure(
      "GET", "/content/articles/{slug}"
    ),
    listArticles: procedure(
      "GET", "/content/articles"
    ),
  },
  customOrders: {
    create: procedure(
      "POST", "/custom-orders"
    ),
    getCatalog: procedure(
      "GET", "/custom-orders/catalog"
    ),
    getMine: procedure(
      "GET", "/custom-orders/{customOrderId}"
    ),
    listMine: procedure(
      "GET", "/custom-orders"
    ),
  },
  customers: {
    completeProfile: procedure(
      "POST", "/customers/profile"
    ),
    createAddress: procedure(
      "POST", "/customers/addresses"
    ),
    listAddresses: procedure(
      "GET", "/customers/addresses"
    ),
    removeAddress: procedure(
      "DELETE", "/customers/addresses/{addressId}"
    ),
    setDefaultAddress: procedure(
      "POST", "/customers/addresses/{addressId}/default"
    ),
    updateAddress: procedure(
      "PATCH", "/customers/addresses/{addressId}"
    ),
    updateProfile: procedure(
      "PATCH", "/customers/profile"
    ),
  },
  inquiries: {
    submitContact: procedure(
      "POST", "/inquiries/contact"
    ),
    submitSupplierApplication: procedure(
      "POST", "/inquiries/supplier"
    ),
  },
  notifications: {
    list: procedure(
      "GET", "/notifications"
    ),
    markAllRead: procedure(
      "POST", "/notifications/read-all"
    ),
    markRead: procedure(
      "POST", "/notifications/{notificationId}/read"
    ),
    unreadCount: procedure(
      "GET", "/notifications/unread-count"
    ),
  },
  orders: {
    cancel: procedure(
      "POST", "/orders/{orderId}/cancel"
    ),
    detail: procedure(
      "GET", "/orders/{orderId}"
    ),
    list: procedure(
      "GET", "/orders"
    ),
    submitRefundDestination: procedure(
      "POST", "/orders/{orderId}/refunds/{refundId}/destination"
    ),
  },
  payments: {
    createAttempt: procedure(
      "POST", "/payments/attempts"
    ),
  },
  reviews: {
    list: procedure(
      "GET", "/products/{productId}/reviews"
    ),
    submit: procedure(
      "POST", "/products/{productId}/reviews"
    ),
  },
  wishlist: {
    list: procedure(
      "GET", "/wishlist"
    ),
    toggle: procedure(
      "PUT", "/wishlist/{productId}"
    ),
  },
} as unknown as ApiContract;
