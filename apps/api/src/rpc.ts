import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { implement } from "@orpc/server";
import { deleteCookie, getCookie, setCookie } from "@orpc/server/helpers";
import {
  CORSPlugin,
  RequestHeadersPlugin,
  ResponseHeadersPlugin,
  StrictGetMethodPlugin
} from "@orpc/server/plugins";
import { apiContract } from "@repo/contracts/api";

import { cms } from "./lib/cms";
import { apiEnv } from "./lib/env";
import { logApiError } from "./lib/logging";
import {
  customerAssertionHeaders,
  signSession,
  verifySession,
  type Session
} from "./lib/session";
import {
  consumeRateLimit,
  requestIdentity
} from "./middleware/rate-limit";
import { deliverOtp } from "./modules/auth/otp-delivery";
import { verifyZibalCallback } from "./modules/payments/payment-verification";
import { createZibalPayment } from "./modules/payments/providers/zibal";

import type {
  RequestHeadersPluginContext,
  ResponseHeadersPluginContext
} from "@orpc/server/plugins";

type BaseContext = RequestHeadersPluginContext & ResponseHeadersPluginContext;
type AuthContext = BaseContext & { session: Session };

const base = implement(apiContract).$context<BaseContext>();
const requestLogging = base.middleware(async ({ next, path, }) => {
  const startedAt = Date.now();
  try {
    return await next();
  } catch (error) {
    logApiError(
      {
        component: "rpc",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "api.procedure",
        operation: path.join(".").slice(
          0, 256
        ),
      }, error, "API procedure failed"
    );
    throw error;
  }
});
const authenticated = base.middleware(async ({ context, errors, next, }) => {
  const token = getCookie(
    context.reqHeaders, "nexload_session"
  );
  const session = token ? verifySession(token) : null;
  if (!session) throw errors.UNAUTHORIZED();
  return next({ context: { ...context, session, } satisfies AuthContext, });
});

const publicProcedures = base.use(requestLogging);
const protectedProcedures = base.use(requestLogging).use(authenticated);

function customerHeaders (context: AuthContext) {
  return { headers: customerAssertionHeaders(context.session), };
}

function setCustomerSession (
  context: BaseContext,
  session: Session
) {
  setCookie(
    context.resHeaders, "nexload_session", signSession(session), {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
      sameSite: "lax",
      secure: apiEnv.nodeEnv === "production",
    }
  );
}

const router = base.router({
  auth: {
    loginWithPassword: publicProcedures.auth.loginWithPassword.handler(async ({ context, errors, input, }) => {
      const identity = requestIdentity(context.reqHeaders);
      if (!consumeRateLimit(
        `password-login:${identity}:${input.phone}`, 10, 15 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
      const result = await cms.operations.auth.authenticatePassword(input);
      setCustomerSession(
        context, {
          displayName: result.displayName,
          phone: result.phone,
          profileComplete: result.profileComplete,
          userId: result.userId,
        }
      );
      return {
        requiresProfileCompletion: !result.profileComplete,
        userId: result.userId,
      };
    }),
    me: protectedProcedures.auth.me.handler(async ({ context, }) => ({
      displayName: context.session.displayName,
      id: context.session.userId,
      phone: context.session.phone,
      requiresProfileCompletion: !context.session.profileComplete,
    })),
    requestOtp: publicProcedures.auth.requestOtp.handler(async ({ context, errors, input, }) => {
      const identity = requestIdentity(context.reqHeaders);
      if (!consumeRateLimit(
        `otp:${identity}:${input.phone}`, 5, 10 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
      const result = await cms.operations.auth.requestOtp({
        phone: input.phone,
        purpose: "login",
      });
      await deliverOtp(
        result.phone, result.deliveryCode
      );
      return {
        challengeToken: result.challengeToken,
        expiresAt: result.expiresAt,
      };
    }),
    requestPasswordReset: publicProcedures.auth.requestPasswordReset.handler(async ({ context, errors, input, }) => {
      const identity = requestIdentity(context.reqHeaders);
      if (!consumeRateLimit(
        `password-reset:${identity}:${input.phone}`, 5, 10 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
      const result = await cms.operations.auth.requestOtp({
        phone: input.phone,
        purpose: "set-password",
      });
      await deliverOtp(
        result.phone, result.deliveryCode
      );
      return {
        challengeToken: result.challengeToken,
        expiresAt: result.expiresAt,
      };
    }),
    resetPassword: publicProcedures.auth.resetPassword.handler(async ({ context, input, }) => {
      const verified = await cms.operations.auth.verifyOtp({
        challengeToken: input.challengeToken,
        code: input.code,
        phone: input.phone,
      });
      const result = await cms.operations.auth.setPassword({
        password: input.password,
        verificationToken: verified.verificationToken,
      });
      setCustomerSession(
        context, {
          displayName: verified.displayName,
          phone: verified.phone,
          profileComplete: verified.profileComplete,
          userId: result.userId,
        }
      );
      return {
        requiresProfileCompletion: !verified.profileComplete,
        userId: result.userId,
      };
    }),
    signOut: protectedProcedures.auth.signOut.handler(async ({ context, }) => {
      deleteCookie(
        context.resHeaders, "nexload_session"
      );
      return { success: true, };
    }),
    verifyOtp: publicProcedures.auth.verifyOtp.handler(async ({ context, errors, input, }) => {
      const identity = requestIdentity(context.reqHeaders);
      if (!consumeRateLimit(
        `otp-verify:${identity}`, 20, 10 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
      const result = await cms.operations.auth.verifyOtp(input);
      setCustomerSession(
        context, {
          displayName: result.displayName,
          phone: result.phone,
          profileComplete: result.profileComplete,
          userId: result.userId,
        }
      );
      return {
        isNewCustomer: result.isNewCustomer,
        requiresProfileCompletion: !result.profileComplete,
        userId: result.userId,
      };
    }),
  },
  cart: {
    clear: protectedProcedures.cart.clear.handler(({ context, }) => cms.operations.carts.clear(
      { customerId: context.session.userId, }, customerHeaders(context)
    )),
    get: protectedProcedures.cart.get.handler(({ context, }) => cms.operations.carts.get(
      { customerId: context.session.userId, }, customerHeaders(context)
    )),
    quote: protectedProcedures.cart.quote.handler(({ context, input, }) => cms.operations.carts.quote(
      {
        customerId: context.session.userId,
        discountCode: input.discountCode,
      }, customerHeaders(context)
    )),
    removeItem: protectedProcedures.cart.removeItem.handler(({ context, input, }) => cms.operations.carts.removeItem(
      { customerId: context.session.userId, itemId: input.itemId, }, customerHeaders(context)
    )),
    setItem: protectedProcedures.cart.setItem.handler(({ context, input, }) => cms.operations.carts.setItem(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
  },
  catalog: {
    detail: publicProcedures.catalog.detail.handler(({ input, }) => cms.operations.catalog.getProductPage(input)),
    listing: publicProcedures.catalog.listing.handler(({ input, }) => cms.operations.catalog.listStorefrontProducts(input)),
  },
  checkout: {
    placeOrder: protectedProcedures.checkout.placeOrder.handler(({ context, input, }) => cms.operations.checkout.placeOrder(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
    preview: protectedProcedures.checkout.preview.handler(({ context, input, }) => cms.operations.checkout.preview(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
  },
  content: {
    getArticle: publicProcedures.content.getArticle.handler(({ input, }) => cms.operations.content.getArticle(input)),
    listArticles: publicProcedures.content.listArticles.handler(({ input, }) => cms.operations.content.listArticles(input)),
  },
  customers: {
    completeProfile: protectedProcedures.customers.completeProfile.handler(async ({ context, input, }) => {
      const result = await cms.operations.customers.completeProfile(
        { customerId: context.session.userId, ...input, }, customerHeaders(context)
      );
      setCustomerSession(
        context, {
          ...context.session,
          displayName: result.fullName,
          profileComplete: true,
        }
      );
      return result;
    }),
    createAddress: protectedProcedures.customers.createAddress.handler(({ context, input, }) => cms.operations.customers.createAddress(
      { customer: context.session.userId, ...input, }, customerHeaders(context)
    )),
    listAddresses: protectedProcedures.customers.listAddresses.handler(({ context, }) => cms.operations.customers.listAddresses(
      { customerId: context.session.userId, }, customerHeaders(context)
    )),
    removeAddress: protectedProcedures.customers.removeAddress.handler(({ context, input, }) => cms.operations.customers.removeAddress(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
    setDefaultAddress: protectedProcedures.customers.setDefaultAddress.handler(({ context, input, }) => cms.operations.customers.setDefaultAddress(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
    updateAddress: protectedProcedures.customers.updateAddress.handler(({ context, input, }) => {
      const { addressId, ...data } = input;
      return cms.operations.customers.updateAddress(
        { addressId, customerId: context.session.userId, data, }, customerHeaders(context)
      );
    }),
  },
  inquiries: {
    submitContact: publicProcedures.inquiries.submitContact.handler(({ context, errors, input, }) => {
      const identity = requestIdentity(context.reqHeaders);
      if (!consumeRateLimit(
        `contact-inquiry:${identity}:${input.phone}`, 5, 60 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
      return cms.operations.inquiries.submitContact(input);
    }),
    submitSupplierApplication: publicProcedures.inquiries.submitSupplierApplication.handler(({ context, errors, input, }) => {
      const identity = requestIdentity(context.reqHeaders);
      if (!consumeRateLimit(
        `supplier-inquiry:${identity}:${input.phone}`, 3, 24 * 60 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
      return cms.operations.inquiries.submitSupplierApplication(input);
    }),
  },
  notifications: {
    list: protectedProcedures.notifications.list.handler(({ context, input, }) => cms.operations.notifications.listForCustomer(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
    markAllRead: protectedProcedures.notifications.markAllRead.handler(({ context, }) => cms.operations.notifications.markAllRead(
      { customerId: context.session.userId, }, customerHeaders(context)
    )),
    markRead: protectedProcedures.notifications.markRead.handler(({ context, input, }) => cms.operations.notifications.markRead(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
    unreadCount: protectedProcedures.notifications.unreadCount.handler(({ context, }) => cms.operations.notifications.unreadCount(
      { customerId: context.session.userId, }, customerHeaders(context)
    )),
  },
  orders: {
    cancel: protectedProcedures.orders.cancel.handler(({ context, input, }) => cms.operations.orders.cancel(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
    detail: protectedProcedures.orders.detail.handler(({ context, input, }) => cms.operations.orders.getForCustomer(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
    list: protectedProcedures.orders.list.handler(({ context, input, }) => cms.operations.orders.listForCustomer(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
  },
  payments: {
    createAttempt: protectedProcedures.payments.createAttempt.handler(async ({ context, input, }) => {
      const attempt = await cms.operations.payments.createAttempt(
        { customerId: context.session.userId, provider: "zibal", ...input, }, customerHeaders(context)
      );
      if (attempt.gatewayToken) {
        return {
          amount: attempt.amount,
          attemptId: attempt.attemptId,
          redirectUrl: `https://gateway.zibal.ir/start/${attempt.gatewayToken}`,
        };
      }
      const gateway = await createZibalPayment({
        amount: attempt.amount,
        orderId: input.orderId,
      });
      await cms.operations.payments.attachGatewayToken(
        {
          attemptId: attempt.attemptId,
          customerId: context.session.userId,
          gatewayToken: gateway.trackId,
        }, customerHeaders(context)
      );
      return {
        amount: attempt.amount,
        attemptId: attempt.attemptId,
        redirectUrl: gateway.redirectUrl,
      };
    }),
    verify: publicProcedures.payments.verify.handler(async ({ context, errors, input, }) => {
      const identity = requestIdentity(context.reqHeaders);
      if (!consumeRateLimit(
        `payment-callback:${identity}`, 60, 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
      if (input.provider !== "zibal") throw new Error("Unsupported payment provider.");
      return verifyZibalCallback(input.providerReference);
    }),
  },
  reviews: {
    list: publicProcedures.reviews.list.handler(({ input, }) => cms.operations.reviews.listForProduct(input)),
    submit: protectedProcedures.reviews.submit.handler(({ context, input, }) => cms.operations.reviews.submit(
      {
        body: input.body,
        customer: context.session.userId,
        product: input.productId,
        rating: input.rating,
        title: input.title,
      }, customerHeaders(context)
    )),
  },
  wishlist: {
    list: protectedProcedures.wishlist.list.handler(({ context, }) => cms.operations.wishlist.list(
      { customerId: context.session.userId, }, customerHeaders(context)
    )),
    toggle: protectedProcedures.wishlist.toggle.handler(({ context, input, }) => cms.operations.wishlist.toggle(
      { customerId: context.session.userId, ...input, }, customerHeaders(context)
    )),
  },
});

export const rpcHandler = new OpenAPIHandler(
  router, {
    plugins: [
      new StrictGetMethodPlugin(),
      new RequestHeadersPlugin(),
      new ResponseHeadersPlugin(),
      new CORSPlugin({
        allowHeaders: [
          "content-type",
          "x-trace-id"
        ],
        allowMethods: [
          "GET",
          "HEAD",
          "POST",
          "PUT",
          "PATCH",
          "DELETE"
        ],
        credentials: true,
        exposeHeaders: ["x-trace-id"],
        origin: (origin) => (apiEnv.allowedOrigins.includes(origin) ? origin : null),
      })
    ],
  }
);
