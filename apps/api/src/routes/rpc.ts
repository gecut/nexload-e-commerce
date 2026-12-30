import { OpenAPIHandler } from "@orpc/openapi/fetch";
import {
  CORSPlugin,
  RequestHeadersPlugin,
  ResponseHeadersPlugin,
  StrictGetMethodPlugin
} from "@orpc/server/plugins";

import { authRouter } from "@/modules/auth";
import { cartRouter } from "@/modules/carts";
import { catalogRouter } from "@/modules/catalog";
import { checkoutRouter } from "@/modules/checkout";
import { contentRouter } from "@/modules/content";
import { customerRouter } from "@/modules/customers";
import { inquiryRouter } from "@/modules/inquiries";
import { notificationRouter } from "@/modules/notifications";
import { orderRouter } from "@/modules/orders";
import { paymentRouter } from "@/modules/payments";
import { returnRouter } from "@/modules/returns";
import { reviewRouter } from "@/modules/reviews";
import { stockAlertRouter } from "@/modules/stock-alerts";
import { wishlistRouter } from "@/modules/wishlists";
import { apiBase, apiEnv } from "@/shared/lib";

export const apiRouter = apiBase.router({
  auth: authRouter,
  cart: cartRouter,
  catalog: catalogRouter,
  checkout: checkoutRouter,
  content: contentRouter,
  customers: customerRouter,
  inquiries: inquiryRouter,
  notifications: notificationRouter,
  orders: orderRouter,
  payments: paymentRouter,
  returns: returnRouter,
  reviews: reviewRouter,
  stockAlerts: stockAlertRouter,
  wishlist: wishlistRouter,
});

export const rpcHandler = new OpenAPIHandler(
  apiRouter, {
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
        // Two hours is the most that Chrome keeps. Without it, the browser asks before nearly every call.
        maxAge: 7200,
        origin: (origin) => (apiEnv.allowedOrigins.includes(origin) ? origin : null),
      })
    ],
  }
);
