import { cmsOperations } from "@repo/contracts/cms";

import { authHandlers } from "./auth/auth.operations";
import { cartHandlers } from "./carts/cart.operations";
import { catalogHandlers } from "./catalog/catalog.operations";
import { checkoutHandlers } from "./checkout/checkout.operations";
import { contentHandlers } from "./content/content.operations";
import { customerHandlers } from "./customers/customer.operations";
import { notificationHandlers } from "./notifications/notification.operations";
import { orderHandlers } from "./orders/order.operations";
import { paymentHandlers } from "./payments/payment.operations";
import { reviewHandlers } from "./reviews/review.operations";
import { wishlistHandlers } from "./wishlist/wishlist.operations";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

export const cmsOperationHandlers: CMSOperationHandlers<typeof cmsOperations> = {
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
  wishlist: {
    ...wishlistHandlers,
  },
};
