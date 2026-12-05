import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { instrumentCmsOperationHandlers } from "../lib/operation-logging";
import { authHandlers } from "./auth/auth.operations";
import { cartHandlers } from "./carts/cart.operations";
import { catalogHandlers } from "./catalog/catalog.operations";
import { checkoutHandlers } from "./checkout/checkout.operations";
import { contentHandlers } from "./content/content.operations";
import { customerHandlers } from "./customers/customer.operations";
import { inquiryHandlers } from "./inquiries/inquiry.operations";
import { notificationHandlers } from "./notifications/notification.operations";
import { orderHandlers } from "./orders/order.operations";
import { paymentHandlers } from "./payments/payment.operations";
import { reviewHandlers } from "./reviews/review.operations";
import { smsHandlers } from "./sms/sms.operations";
import { wishlistHandlers } from "./wishlist/wishlist.operations";

const operationHandlers: CMSOperationHandlers<typeof cmsOperations> = {
  auth: {
    ...authHandlers,
  },
  carts: {
    ...cartHandlers,
  },
  catalog: {
    ...catalogHandlers,
  },
  checkout: {
    ...checkoutHandlers,
  },
  content: {
    ...contentHandlers,
  },
  customers: {
    ...customerHandlers,
  },
  inquiries: {
    ...inquiryHandlers,
  },
  notifications: {
    ...notificationHandlers,
  },
  orders: {
    ...orderHandlers,
  },
  payments: {
    ...paymentHandlers,
  },
  reviews: {
    ...reviewHandlers,
  },
  sms: {
    ...smsHandlers,
  },
  wishlist: {
    ...wishlistHandlers,
  },
};

export const cmsOperationHandlers = instrumentCmsOperationHandlers(
  operationHandlers,
);
