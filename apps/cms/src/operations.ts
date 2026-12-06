import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { authHandlers } from "./modules/auth/auth.operations";
import { cartHandlers } from "./modules/carts/cart.operations";
import { catalogHandlers } from "./modules/catalog/catalog.operations";
import { checkoutHandlers } from "./modules/checkout/checkout.operations";
import { contentHandlers } from "./modules/content/content.operations";
import { customerHandlers } from "./modules/customers/customer.operations";
import { inquiryHandlers } from "./modules/inquiries/inquiry.operations";
import { notificationHandlers } from "./modules/notifications/notification.operations";
import { orderHandlers } from "./modules/orders/order.operations";
import { paymentHandlers } from "./modules/payments/payment.operations";
import { reviewHandlers } from "./modules/reviews/review.operations";
import { smsHandlers } from "./modules/sms/sms.operations";
import { wishlistHandlers } from "./modules/wishlist/wishlist.operations";
import { instrumentCmsOperationHandlers } from "./shared/lib/operation-logging.service";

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
