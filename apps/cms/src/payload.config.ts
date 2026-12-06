import path from "node:path";
import { fileURLToPath } from "node:url";

import { postgresAdapter } from "@payloadcms/db-postgres";
import { fa } from "@payloadcms/translations/languages/fa";
import { cmsOperations } from "@repo/contracts/cms";
import { buildConfig } from "payload";
import sharp from "sharp";

import { createEditor } from "@nexload-sdk/payload-editor";
import { createPayloadEndpoints } from "@nexload-sdk/payload-operations/server";
import { nexloadPreset } from "@nexload-sdk/payload-preset";

import { jobs } from "./jobs";
import { AuthChallenges } from "./modules/auth/auth-challenge.collection";
import { Customers } from "./modules/auth/customer.collection";
import { ServiceAccounts } from "./modules/auth/service-account.collection";
import { Staff } from "./modules/auth/staff.collection";
import { CartItems } from "./modules/carts/cart-item.collection";
import { Carts } from "./modules/carts/cart.collection";
import { Categories } from "./modules/catalog/category.collection";
import { Media } from "./modules/catalog/media.collection";
import { ProductCategories } from "./modules/catalog/product-category.collection";
import { ProductMedia } from "./modules/catalog/product-media.collection";
import { ProductTags } from "./modules/catalog/product-tag.collection";
import { ProductVariants } from "./modules/catalog/product-variant.collection";
import { Products } from "./modules/catalog/product.collection";
import { Tags } from "./modules/catalog/tag.collection";
import { DiscountCategories } from "./modules/checkout/discount-category.collection";
import { DiscountProducts } from "./modules/checkout/discount-product.collection";
import { DiscountRedemptions } from "./modules/checkout/discount-redemption.collection";
import { Discounts } from "./modules/checkout/discount.collection";
import { ShippingMethods } from "./modules/checkout/shipping-method.collection";
import { ArticleCategories } from "./modules/content/article-category.collection";
import { Articles } from "./modules/content/article.collection";
import { Faqs } from "./modules/content/faq.collection";
import { LegalPagesGlobal } from "./modules/content/legal-pages.global";
import { Navigation } from "./modules/content/navigation.global";
import { Pages } from "./modules/content/page.collection";
import { StoreSettingsGlobal } from "./modules/content/store-settings.global";
import { Addresses } from "./modules/customers/address.collection";
import { Inquiries } from "./modules/inquiries/inquiry.collection";
import { OutboxEvents } from "./modules/integration/outbox-event.collection";
import { NotificationDeliveries } from "./modules/notifications/notification-delivery.collection";
import { Notifications } from "./modules/notifications/notification.collection";
import { OrderEvents } from "./modules/orders/order-event.collection";
import { OrderItems } from "./modules/orders/order-item.collection";
import { Orders } from "./modules/orders/order.collection";
import { PaymentAttempts } from "./modules/payments/payment-attempt.collection";
import { PaymentVerifications } from "./modules/payments/payment-verification.collection";
import { Payments } from "./modules/payments/payment.collection";
import { PaymentRefunds } from "./modules/refunds/payment-refund.collection";
import { Reviews } from "./modules/reviews/review.collection";
import { CommercePolicyGlobal } from "./modules/settings/commerce-policy.global";
import { SmsSettingsGlobal } from "./modules/sms/sms-settings.global";
import { WishlistItems } from "./modules/wishlist/wishlist-item.collection";
import { cmsOperationHandlers } from "./operations";
import {
  localizeCollection,
  localizeGlobal,
} from "./shared/lib/admin-localization.util";
import { cmsEnv } from "./shared/lib/env.constants";
import { cmsOperationAccess, serviceOperationAccess } from "./shared/lib/operation.access";
import { editorFeatures } from "./shared/lib/rich-text-editor.util";

const directory = path.dirname(fileURLToPath(import.meta.url));

export const commerceCollections = [
  Staff,
  Customers,
  ServiceAccounts,
  AuthChallenges,
  Media,
  Categories,
  Products,
  ProductVariants,
  ProductCategories,
  ProductMedia,
  Tags,
  ProductTags,
  Addresses,
  Carts,
  CartItems,
  WishlistItems,
  ShippingMethods,
  Discounts,
  DiscountProducts,
  DiscountCategories,
  DiscountRedemptions,
  Orders,
  OrderItems,
  OrderEvents,
  Payments,
  PaymentAttempts,
  PaymentVerifications,
  PaymentRefunds,
  Reviews,
  Notifications,
  NotificationDeliveries,
  ArticleCategories,
  Articles,
  Pages,
  Faqs,
  Inquiries,
  OutboxEvents,
].map(localizeCollection);

export const commerceGlobals = [
  Navigation,
  StoreSettingsGlobal,
  CommercePolicyGlobal,
  SmsSettingsGlobal,
  LegalPagesGlobal,
].map(localizeGlobal);

export default buildConfig({
  admin: {
    importMap: { baseDir: directory },
    user: "staff",
  },
  collections: [...commerceCollections],
  db: postgresAdapter({
    pool: { connectionString: cmsEnv.databaseUrl },
    push: false,
  }),
  endpoints: createPayloadEndpoints({
    access: {
      default: serviceOperationAccess,
      overrides: cmsOperationAccess,
    },
    basePath: "/commerce",
    handlers: cmsOperationHandlers,
    operations: cmsOperations,
  }),
  editor: createEditor({ preset: "standard", features: editorFeatures, }),
  globals: commerceGlobals,
  i18n: {
    fallbackLanguage: "fa",
    supportedLanguages: { fa, },
    translations: {
      fa: {
        authentication: {
          emailOrUsername: "شماره همراه",
          forgotPasswordUsernameInstructions:
            "شماره همراه خود را وارد کنید.",
          username: "شماره همراه",
          usernameNotValid: "شماره همراه واردشده معتبر نیست.",
        },
        error: {
          usernameAlreadyRegistered:
            "کاربری با این شماره همراه قبلاً ثبت‌نام کرده است.",
          usernameOrPasswordIncorrect:
            "شماره همراه یا رمز عبور اشتباه است.",
        },
        validation: {
          username: "یک شماره همراه معتبر وارد کنید.",
        },
      },
    },
  },
  jobs,
  plugins: nexloadPreset({
    audit: {
      // these collections are written by jobs on every event; auditing them only adds log volume
      exclude: ["outbox-events", "auth-challenges", "notification-deliveries"],
    },
  }),
  secret: cmsEnv.payloadSecret,
  sharp,
  typescript: {
    outputFile: path.resolve(directory, "generated/payload-types.ts"),
  },
});
