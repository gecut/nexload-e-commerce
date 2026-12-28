import { oc } from "@orpc/contract";

import { accountChangeErrors, placeOrderErrors } from "../../shared/lib/index";
import { authApiContract } from "../auth/index";
import { cartsApiContract } from "../carts/index";
import { catalogApiContract } from "../catalog/index";
import { checkoutApiContract } from "../checkout/index";
import { contentApiContract } from "../content/index";
import { customOrdersApiContract } from "../custom-orders/index";
import { customersApiContract } from "../customers/index";
import { inquiriesApiContract } from "../inquiries/index";
import { notificationsApiContract } from "../notifications/index";
import { ordersApiContract } from "../orders/index";
import { paymentsApiContract } from "../payments/index";
import { returnsApiContract } from "../returns/index";
import { reviewsApiContract } from "../reviews/index";
import { stockAlertsApiContract } from "../stock-alerts/index";
import { wishlistApiContract } from "../wishlist/index";

export const apiContract = oc
  .errors({
    BAD_REQUEST: { message: "درخواست ارسال‌شده نامعتبر است.", },
    CONFLICT: { message: "درخواست با وضعیت فعلی سازگار نیست.", },
    FORBIDDEN: { message: "اجازه انجام این عملیات را ندارید.", },
    INTERNAL_SERVER_ERROR: { message: "خطای پیش‌بینی‌نشده‌ای رخ داد.", },
    NOT_FOUND: { message: "مورد درخواستی پیدا نشد.", },
    RATE_LIMITED: { message: "تعداد درخواست‌ها بیش از حد مجاز است.", status: 429, },
    SMS_DELIVERY_FAILED: { message: "ارسال پیامک ممکن نشد. کمی بعد دوباره تلاش کنید.", status: 503, },
    UNAUTHORIZED: { message: "ابتدا وارد حساب کاربری شوید.", },
    ...accountChangeErrors,
    ...placeOrderErrors,
  })
  .router({
    auth: authApiContract,
    cart: cartsApiContract,
    catalog: catalogApiContract,
    checkout: checkoutApiContract,
    content: contentApiContract,
    customOrders: customOrdersApiContract,
    customers: customersApiContract,
    inquiries: inquiriesApiContract,
    notifications: notificationsApiContract,
    orders: ordersApiContract,
    payments: paymentsApiContract,
    returns: returnsApiContract,
    reviews: reviewsApiContract,
    stockAlerts: stockAlertsApiContract,
    wishlist: wishlistApiContract,
  });

export type ApiContract = typeof apiContract;
