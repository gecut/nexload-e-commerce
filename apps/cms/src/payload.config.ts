import path from "node:path";
import { fileURLToPath } from "node:url";

import { postgresAdapter } from "@payloadcms/db-postgres";
import { fa } from "@payloadcms/translations/languages/fa";
import { cmsOperations } from "@repo/contracts/cms";
import { buildConfig, type JobsConfig } from "payload";
import sharp from "sharp";

import { shopDashboard } from "@/admin/widgets/dashboard.config";
import { AuthChallenges, authHandlers, Customers, ServiceAccounts, Staff } from "@/modules/auth";
import { cartHandlers, CartItems, Carts } from "@/modules/carts";
import {
  Brands,
  catalogHandlers,
  Categories,
  Media,
  ProductCategories,
  ProductMedia,
  Products,
  ProductTags,
  ProductVariants,
  saleBoundariesJob,
  salesScoreJob,
  Tags,
} from "@/modules/catalog";
import {
  checkoutHandlers,
  DiscountCategories,
  DiscountProducts,
  DiscountRedemptions,
  Discounts,
  ShippingMethods,
} from "@/modules/checkout";
import {
  ArticleCategories,
  Articles,
  ContactChannelsGlobal,
  contentHandlers,
  Faqs,
  HomePageGlobal,
  LegalPagesGlobal,
  Navigation,
  Pages,
  StoreSettingsGlobal,
} from "@/modules/content";
import {
  CustomOrderAdjustments,
  CustomOrderEvents,
  customOrderExpiryJob,
  CustomOrderFiles,
  customOrderHandlers,
  CustomOrders,
  CustomOrderSettingsGlobal,
  DecorationMethods,
  Fabrics,
  HatModels,
  HatSizes,
} from "@/modules/custom-orders";
import { Addresses, customerHandlers } from "@/modules/customers";
import { Inquiries, inquiryHandlers } from "@/modules/inquiries";
import { OutboxEvents } from "@/modules/integration";
import {
  notificationHandlers,
  notificationProjectorJob,
  Notifications,
} from "@/modules/notifications";
import { OrderEvents, orderExpiryJob, orderHandlers, OrderItems, Orders } from "@/modules/orders";
import {
  createShopPaymentPlugin,
  PAYMENT_QUEUE,
  paymentEventHandlers,
  paymentHandlers,
  Payments,
  PaymentSettlements,
} from "@/modules/payments";
import { PaymentRefunds } from "@/modules/refunds";
import { OrderReturns, returnHandlers, ReturnPhotos } from "@/modules/returns";
import { reviewHandlers, Reviews } from "@/modules/reviews";
import { searchSyncJob } from "@/modules/search";
import { CommercePolicyGlobal } from "@/modules/settings";
import { createShopSmsPlugin, SmsDispatchKeys, smsHandlers, smsHealthJob, SmsSettingsGlobal } from "@/modules/sms";
import { stockAlertHandlers, StockAlerts, stockAlertsJob } from "@/modules/stock-alerts";
import { wishlistHandlers, WishlistItems } from "@/modules/wishlist";
import {
  adminPresentationPlugin,
  ARTWORK_OPERATION_MAX_BODY_BYTES,
  artworkOperationAccess,
  cmsEnv,
  cmsOperationAccess,
  configurePersianValidation,
  createShopEditor,
  instrumentCmsOperationHandlers,
  RETURN_OPERATION_MAX_BODY_BYTES,
  returnPhotoOperationAccess,
  serviceOperationAccess,
} from "@/shared/lib";
import { type CMSOperationHandlers, createPayloadEndpoints } from "@nexload-sdk/payload-operations/server";
import { nexloadPreset } from "@nexload-sdk/payload-preset";

const directory = path.dirname(fileURLToPath(import.meta.url));

const jobs: JobsConfig = {
  autoRun: [
    { queue: "default", },
    { queue: "commerce-orders", },
    { queue: "commerce-catalog", },
    { queue: "commerce-notifications", },
    { queue: "commerce-notifications-sms", },
    { queue: PAYMENT_QUEUE, },
    // Schedules are evaluated on autoRun ticks, so the search queue ticks as often as its 10 s schedule.
    { cron: "*/10 * * * * *", queue: "search", }
  ],
  tasks: [
    orderExpiryJob,
    customOrderExpiryJob,
    notificationProjectorJob,
    smsHealthJob,
    searchSyncJob,
    saleBoundariesJob,
    salesScoreJob,
    stockAlertsJob
  ],
};

const operationHandlers: CMSOperationHandlers<typeof cmsOperations> = {
  auth: { ...authHandlers, },
  carts: { ...cartHandlers, },
  catalog: { ...catalogHandlers, },
  checkout: { ...checkoutHandlers, },
  content: { ...contentHandlers, },
  customOrders: { ...customOrderHandlers, },
  customers: { ...customerHandlers, },
  inquiries: { ...inquiryHandlers, },
  notifications: { ...notificationHandlers, },
  orders: { ...orderHandlers, },
  payments: { ...paymentHandlers, },
  returns: { ...returnHandlers, },
  reviews: { ...reviewHandlers, },
  sms: { ...smsHandlers, },
  stockAlerts: { ...stockAlertHandlers, },
  wishlist: { ...wishlistHandlers, },
};

const cmsOperationHandlers = instrumentCmsOperationHandlers(
  operationHandlers,
);

/*
 * The operations that carry artwork bytes take a larger body than the 1 MB default, and one endpoint set has one
 * body limit, so they are mounted as their own set on the same base path.
 */
const {
  create: createCustomOrderOperation,
  replaceFile: replaceCustomOrderFileOperation,
  ...customOrderOperations
} = cmsOperations.customOrders;
const {
  create: createCustomOrderHandler,
  replaceFile: replaceCustomOrderFileHandler,
  ...customOrderOperationHandlers
} = cmsOperationHandlers.customOrders;
// The same for the photos of a return request, with a limit of its own.
const { create: createReturnOperation, ...returnOperations } = cmsOperations.returns;
const { create: createReturnHandler, ...returnOperationHandlers } = cmsOperationHandlers.returns;

const operationEndpoints = [
  ...createPayloadEndpoints({
    access: {
      default: serviceOperationAccess,
      overrides: cmsOperationAccess,
    },
    basePath: "/commerce",
    handlers: { ...cmsOperationHandlers, customOrders: customOrderOperationHandlers, returns: returnOperationHandlers, },
    operations: { ...cmsOperations, customOrders: customOrderOperations, returns: returnOperations, },
  }),
  ...createPayloadEndpoints({
    access: {
      default: serviceOperationAccess,
      overrides: artworkOperationAccess,
    },
    basePath: "/commerce",
    handlers: { customOrders: { create: createCustomOrderHandler, replaceFile: replaceCustomOrderFileHandler, }, },
    maxBodyBytes: ARTWORK_OPERATION_MAX_BODY_BYTES,
    operations: { customOrders: { create: createCustomOrderOperation, replaceFile: replaceCustomOrderFileOperation, }, },
  }),
  ...createPayloadEndpoints({
    access: {
      default: serviceOperationAccess,
      overrides: returnPhotoOperationAccess,
    },
    basePath: "/commerce",
    handlers: { returns: { create: createReturnHandler, }, },
    maxBodyBytes: RETURN_OPERATION_MAX_BODY_BYTES,
    operations: { returns: { create: createReturnOperation, }, },
  }),
];

export const commerceCollections = [
  Staff,
  Customers,
  ServiceAccounts,
  AuthChallenges,
  Media,
  Categories,
  Brands,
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
  StockAlerts,
  ShippingMethods,
  Discounts,
  DiscountProducts,
  DiscountCategories,
  DiscountRedemptions,
  Orders,
  OrderItems,
  OrderEvents,
  Payments,
  PaymentRefunds,
  PaymentSettlements,
  OrderReturns,
  ReturnPhotos,
  Reviews,
  Notifications,
  ArticleCategories,
  Articles,
  Pages,
  Faqs,
  Inquiries,
  HatModels,
  Fabrics,
  HatSizes,
  DecorationMethods,
  CustomOrders,
  CustomOrderFiles,
  CustomOrderAdjustments,
  CustomOrderEvents,
  OutboxEvents,
  SmsDispatchKeys,
];

export const commerceGlobals = [
  HomePageGlobal,
  Navigation,
  ContactChannelsGlobal,
  StoreSettingsGlobal,
  CommercePolicyGlobal,
  SmsSettingsGlobal,
  LegalPagesGlobal,
  CustomOrderSettingsGlobal,
];

configurePersianValidation();

export default buildConfig({
  admin: {
    avatar: "default",
    components: {
      afterLogin: ["@/admin/brand/login-header.comp#BrandLoginHelp"],
      beforeDashboard: ["@/admin/start-page/header.comp#StartPageHeader"],
      beforeLogin: ["@/admin/brand/login-header.comp#BrandLoginHeader"],
      beforeNavLinks: ["@/admin/rail/daily-links.comp#DailyLinks"],
      graphics: {
        Icon: "@/admin/brand/icon.comp#BrandIcon",
        Logo: "@/admin/brand/logo.comp#BrandLogo",
      },
    },
    // Payload adds a widget of its own to the array that it gets, so it gets a copy.
    dashboard: { ...shopDashboard, widgets: [...shopDashboard.widgets] },
    // For the dates without a slot for a component: the document header and the versions list.
    dateFormat: "d MMMM yyyy، HH:mm",
    importMap: { baseDir: directory },
    meta: {
      description: "پنل مدیریت فروشگاه کلاهت‌باکس",
      titleSuffix: " - پنل مدیریت کلاهت‌باکس",
    },
    theme: "light",
    user: "staff",
  },
  collections: [...commerceCollections],
  db: postgresAdapter({
    pool: { connectionString: cmsEnv.databaseUrl },
    push: false,
  }),
  endpoints: operationEndpoints,
  editor: createShopEditor("short"),
  globals: commerceGlobals,
  i18n: {
    fallbackLanguage: "fa",
    supportedLanguages: { fa, },
  },
  jobs,
  plugins: [
    ...nexloadPreset({
      audit: {
        // these collections are written by jobs on every event; auditing them only adds log volume
        exclude: ["outbox-events", "auth-challenges", "sms-messages", "sms-dispatch-keys", "payment-events", "payment-tasks", "stock-alerts"],
      },
    }),
    createShopSmsPlugin(),
    createShopPaymentPlugin({ events: paymentEventHandlers, }),
    adminPresentationPlugin,
  ],
  secret: cmsEnv.payloadSecret,
  sharp,
  typescript: {
    outputFile: path.resolve(directory, "generated/payload-types.ts"),
  },
});
