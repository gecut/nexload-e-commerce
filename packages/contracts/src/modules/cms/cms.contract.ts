import { defineCMSOperations } from "@nexload-sdk/payload-operations/contract";

import { authCmsContract } from "../auth/index";
import { cartsCmsContract } from "../carts/index";
import { catalogCmsContract } from "../catalog/index";
import { checkoutCmsContract } from "../checkout/index";
import { contentCmsContract } from "../content/index";
import { customOrdersCmsContract } from "../custom-orders/index";
import { customersCmsContract } from "../customers/index";
import { inquiriesCmsContract } from "../inquiries/index";
import { notificationsCmsContract } from "../notifications/index";
import { ordersCmsContract } from "../orders/index";
import { paymentsCmsContract } from "../payments/index";
import { returnsCmsContract } from "../returns/index";
import { reviewsCmsContract } from "../reviews/index";
import { smsCmsContract } from "../sms/index";
import { stockAlertsCmsContract } from "../stock-alerts/index";
import { wishlistCmsContract } from "../wishlist/index";

export const cmsOperations = defineCMSOperations({
  auth: authCmsContract,
  carts: cartsCmsContract,
  catalog: catalogCmsContract,
  checkout: checkoutCmsContract,
  content: contentCmsContract,
  customOrders: customOrdersCmsContract,
  customers: customersCmsContract,
  inquiries: inquiriesCmsContract,
  orders: ordersCmsContract,
  notifications: notificationsCmsContract,
  payments: paymentsCmsContract,
  returns: returnsCmsContract,
  reviews: reviewsCmsContract,
  sms: smsCmsContract,
  stockAlerts: stockAlertsCmsContract,
  wishlist: wishlistCmsContract,
});
