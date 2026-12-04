import type {
  RequestHeadersPluginContext,
  ResponseHeadersPluginContext
} from "@orpc/server/plugins";
import type { SkippedCartItem } from "@repo/contracts/cms";

import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { implement } from "@orpc/server";
import {
  CORSPlugin,
  RequestHeadersPlugin,
  ResponseHeadersPlugin,
  StrictGetMethodPlugin
} from "@orpc/server/plugins";
import { apiContract } from "@repo/contracts/api";

import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import { cms } from "./lib/cms";
import { apiEnv } from "./lib/env";
import { logApiError } from "./lib/logging";
import {
  anonymousAssertionHeaders,
  type CartOwner,
  cartOwnerAssertionHeaders,
  customerAssertionHeaders,
  type Session,
  signSession,
  verifySession
} from "./lib/session";
import {
  clearCookieHeaders,
  GUEST_COOKIE,
  GUEST_MAX_AGE_SECONDS,
  LEGACY_GUEST_COOKIE,
  LEGACY_SESSION_COOKIE,
  readGuestId,
  readSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  setCookieHeaders
} from "./lib/session-cookies";
import {
  clientIdentity,
  consumeRateLimit
} from "./middleware/rate-limit";
import { deliverOtp } from "./modules/auth/otp-delivery";
import { createZibalPayment } from "./modules/payments/providers/zibal";
import { tomanToRial } from "./modules/payments/rial";

type BaseContext = RequestHeadersPluginContext & ResponseHeadersPluginContext & {
  clientAddress: string | undefined
};
type AuthContext = BaseContext & { session: Session };
type CartContext = BaseContext & {
  cartOwner: CartOwner
  session: Session | null
};

function identityOf (context: BaseContext): string {
  return clientIdentity({
    headers: context.reqHeaders,
    remoteAddress: context.clientAddress,
    trustedHeader: apiEnv.trustedProxyHeader,
  });
}

const secureCookies = apiEnv.nodeEnv === "production";

function appendCookies (context: BaseContext, headers: string[]) {
  for (const header of headers) context.resHeaders?.append(
    "set-cookie", header
  );
}

function writeCookie (context: BaseContext, name: string, value: string, maxAgeSeconds: number) {
  appendCookies(
    context, setCookieHeaders({
      domain: apiEnv.sessionCookieDomain,
      maxAgeSeconds,
      name,
      secure: secureCookies,
      value,
    })
  );
}

/** Clears the domain cookie and its host-only legacy name, which never had a `Domain`. */
function clearCookie (context: BaseContext, name: string, legacyName: string) {
  appendCookies(
    context, [
      ...clearCookieHeaders({ domain: apiEnv.sessionCookieDomain, name, secure: secureCookies, }),
      ...clearCookieHeaders({ domain: "", name: legacyName, secure: secureCookies, }),
    ]
  );
}

function clearLegacyCookie (context: BaseContext, legacyName: string) {
  appendCookies(
    context, clearCookieHeaders({ domain: "", name: legacyName, secure: secureCookies, })
  );
}

/** Reads the session; a valid legacy cookie moves to the new name, and a legacy cookie is always cleared. */
function readSession (context: BaseContext): Session | null {
  const found = readSessionToken(context.reqHeaders?.get("cookie") ?? null);
  const session = found ? verifySession(found.token) : null;

  if (found?.legacy) {
    if (session) writeCookie(
      context, SESSION_COOKIE, found.token, SESSION_MAX_AGE_SECONDS
    );
    clearLegacyCookie(
      context, LEGACY_SESSION_COOKIE
    );
  }

  return session;
}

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
/** A CMS 401 means the session was revoked: the cookie is cleared and the caller gets 401. Other errors pass unchanged. */
async function endRevokedSession<T> (
  context: BaseContext,
  unauthorized: () => Error,
  run: () => T
): Promise<Awaited<T>> {
  try {
    return await run();
  } catch (error) {
    if (!isDefinedError(
      error, "UNAUTHORIZED"
    )) throw error;
    clearCookie(
      context, SESSION_COOKIE, LEGACY_SESSION_COOKIE
    );
    throw unauthorized();
  }
}

const authenticated = base.middleware(async ({ context, errors, next, }) => {
  const session = readSession(context);

  if (!session) throw errors.UNAUTHORIZED();

  return endRevokedSession(
    context, () => errors.UNAUTHORIZED(), () => next({ context: { ...context, session, } satisfies AuthContext, })
  );
});

const cartSession = base.middleware(async ({ context, errors, next, }) => {
  const session = readSession(context);
  let cartOwner: CartOwner;

  if (session) {
    cartOwner = { customerId: session.userId, };
  } else {
    const guest = readGuestId(context.reqHeaders?.get("cookie") ?? null);
    const anonymousSessionId = guest?.value ?? crypto.randomUUID();

    if (!guest || guest.legacy) writeCookie(
      context, GUEST_COOKIE, anonymousSessionId, GUEST_MAX_AGE_SECONDS
    );
    if (guest?.legacy) clearLegacyCookie(
      context, LEGACY_GUEST_COOKIE
    );
    cartOwner = { anonymousSessionId, };
  }

  const proceed = () => next({
    context: {
      ...context,
      cartOwner,
      session,
    },
  });

  return session
    ? endRevokedSession(
      context, () => errors.UNAUTHORIZED(), proceed
    )
    : proceed();
});

const publicProcedures = base.use(requestLogging);
const protectedProcedures = base.use(requestLogging).use(authenticated);
const cartProcedures = base.use(requestLogging).use(cartSession);

function customerHeaders (context: AuthContext) {
  return { headers: customerAssertionHeaders(context.session), };
}

function cartHeaders (context: CartContext) {
  return {
    headers: cartOwnerAssertionHeaders({
      ...context.cartOwner,
      sessionVersion: context.session?.sessionVersion,
    }),
  };
}

/** Merges the guest cart into the customer cart; a failure is logged and the login goes on with nothing skipped. */
async function syncGuestCartOnLogin (
  context: BaseContext,
  customerId: string | number,
  sessionVersion: number
): Promise<SkippedCartItem[]> {
  const anonymousSessionId = readGuestId(context.reqHeaders?.get("cookie") ?? null)?.value;

  if (!anonymousSessionId) return [];

  try {
    const headers = {
      ...anonymousAssertionHeaders(anonymousSessionId),
      ...customerAssertionHeaders({
        sessionVersion,
        userId: customerId,
      }),
    };
    const merged = await cms.operations.carts.merge(
      {
        anonymousSessionId,
        customerId,
      }, { headers, }
    );
    clearCookie(
      context, GUEST_COOKIE, LEGACY_GUEST_COOKIE
    );

    return merged.skippedItems;
  } catch (error) {
    logApiError(
      {
        component: "rpc",
        durationMs: 0,
        event: "cart.merge",
        operation: "auth.mergeGuestCart",
      }, error, "Failed to merge guest cart on login"
    );

    return [];
  }
}

/** The optional login output field: present only when the merge skipped a line. */
function skippedCartItemsOutput (skippedCartItems: SkippedCartItem[]) {
  return skippedCartItems.length > 0 ? { skippedCartItems, } : {};
}

function setCustomerSession (
  context: BaseContext,
  session: Session
) {
  writeCookie(
    context, SESSION_COOKIE, signSession(session), SESSION_MAX_AGE_SECONDS
  );
  clearLegacyCookie(
    context, LEGACY_SESSION_COOKIE
  );
}

async function saveProfileName (
  context: AuthContext,
  input: { firstName: string; lastName: string }
) {
  const result = await cms.operations.customers.completeProfile(
    { customerId: context.session.userId, ...input, }, customerHeaders(context)
  );
  // The spread keeps sessionVersion: renaming must not end the customer's sessions.
  setCustomerSession(
    context, {
      ...context.session,
      displayName: result.fullName,
      profileComplete: true,
    }
  );

  return result;
}

const router = base.router({
  auth: {
    loginWithPassword: publicProcedures.auth.loginWithPassword.handler(async ({ context, errors, input, }) => {
      const identity = identityOf(context);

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
          sessionVersion: result.sessionVersion,
          userId: result.userId,
        }
      );
      const skippedCartItems = await syncGuestCartOnLogin(
        context, result.userId, result.sessionVersion
      );

      return {
        requiresProfileCompletion: !result.profileComplete,
        userId: result.userId,
        ...skippedCartItemsOutput(skippedCartItems),
      };
    }),
    me: protectedProcedures.auth.me.handler(async ({ context, }) => {
      const profile = await cms.operations.customers.getSessionProfile(
        { customerId: context.session.userId, }, customerHeaders(context)
      );

      return {
        displayName: profile.displayName,
        id: profile.userId,
        phone: profile.phone,
        requiresProfileCompletion: !profile.profileComplete,
      };
    }),
    requestOtp: publicProcedures.auth.requestOtp.handler(async ({ context, errors, input, }) => {
      const identity = identityOf(context);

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
      const identity = identityOf(context);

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
    resetPassword: publicProcedures.auth.resetPassword.handler(async ({ context, errors, input, }) => {
      const identity = identityOf(context);

      if (!consumeRateLimit(
        `password-reset-verify:${identity}:${input.phone}`, 10, 15 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }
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
          sessionVersion: result.sessionVersion,
          userId: result.userId,
        }
      );
      const skippedCartItems = await syncGuestCartOnLogin(
        context, result.userId, result.sessionVersion
      );

      return {
        requiresProfileCompletion: !verified.profileComplete,
        userId: result.userId,
        ...skippedCartItemsOutput(skippedCartItems),
      };
    }),
    signOut: protectedProcedures.auth.signOut.handler(async ({ context, }) => {
      const startedAt = Date.now();

      try {
        await cms.operations.auth.revokeSessions(
          { customerId: context.session.userId, }, customerHeaders(context)
        );
      } catch (error) {
        // A CMS 401 means the session is already revoked: an expected outcome, not an error.
        if (!isDefinedError(
          error, "UNAUTHORIZED"
        )) {
          logApiError(
            {
              component: "rpc",
              durationMs: Math.max(
                0, Date.now() - startedAt
              ),
              event: "auth.sign_out.revoke",
              operation: "auth.signOut",
            }, error, "Failed to revoke sessions on sign-out"
          );
        }
      }
      clearCookie(
        context, SESSION_COOKIE, LEGACY_SESSION_COOKIE
      );

      return { success: true, };
    }),
    verifyOtp: publicProcedures.auth.verifyOtp.handler(async ({ context, errors, input, }) => {
      const identity = identityOf(context);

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
          sessionVersion: result.sessionVersion,
          userId: result.userId,
        }
      );
      const skippedCartItems = await syncGuestCartOnLogin(
        context, result.userId, result.sessionVersion
      );

      return {
        isNewCustomer: result.isNewCustomer,
        requiresProfileCompletion: !result.profileComplete,
        userId: result.userId,
        ...skippedCartItemsOutput(skippedCartItems),
      };
    }),
  },
  cart: {
    clear: cartProcedures.cart.clear.handler(({ context, }) => cms.operations.carts.clear(
      context.cartOwner, cartHeaders(context)
    )),
    get: cartProcedures.cart.get.handler(({ context, }) => cms.operations.carts.get(
      context.cartOwner, cartHeaders(context)
    )),
    quote: cartProcedures.cart.quote.handler(({ context, input, }) => cms.operations.carts.quote(
      {
        ...context.cartOwner,
        discountCode: input.discountCode,
      }, cartHeaders(context)
    )),
    removeItem: cartProcedures.cart.removeItem.handler(({ context, input, }) => cms.operations.carts.removeItem(
      { ...context.cartOwner, itemId: input.itemId, }, cartHeaders(context)
    )),
    setItem: cartProcedures.cart.setItem.handler(({ context, input, }) => cms.operations.carts.setItem(
      {
        ...context.cartOwner,
        quantity: input.quantity,
        variantId: input.variantId,
      }, cartHeaders(context)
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
    completeProfile: protectedProcedures.customers.completeProfile.handler(({ context, input, }) => saveProfileName(
      context, input
    )),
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
    updateProfile: protectedProcedures.customers.updateProfile.handler(({ context, input, }) => saveProfileName(
      context, input
    )),
  },
  inquiries: {
    submitContact: publicProcedures.inquiries.submitContact.handler(({ context, errors, input, }) => {
      const identity = identityOf(context);

      if (!consumeRateLimit(
        `contact-inquiry:${identity}:${input.phone}`, 5, 60 * 60_000
      )) {
        throw errors.RATE_LIMITED();
      }

      return cms.operations.inquiries.submitContact(input);
    }),
    submitSupplierApplication: publicProcedures.inquiries.submitSupplierApplication.handler(({ context, errors, input, }) => {
      const identity = identityOf(context);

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
      const amountInRials = tomanToRial(attempt.amount);
      const gateway = await createZibalPayment({
        amount: amountInRials,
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
