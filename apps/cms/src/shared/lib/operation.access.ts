import type { cmsOperations } from "@repo/contracts/cms";

import { customOrderSettingsBounds } from "@repo/schema/custom-orders/settings";
import { orderReturnBounds } from "@repo/schema/returns/labels";

import type {
  CMSOperationAccess,
  CMSOperationAccessOverrides,
} from "@nexload-sdk/payload-operations/server";

import { isAdmin, isService, isStaff } from "./principal.access";

export const commerceOperationAccess: CMSOperationAccess = ({ req }) =>
  isAdmin(req.user) || isService(req.user, "commerce:write");

export const paymentVerificationOperationAccess: CMSOperationAccess = ({ req }) =>
  isAdmin(req.user) || isService(req.user, "payments:verify");

const adminOperationAccess: CMSOperationAccess = ({ req }) => isAdmin(req.user);

export const serviceOperationAccess = commerceOperationAccess;

/**
 * Only `apps/api`. The sign-in operations answer with codes and password results of customers,
 * so not even an admin may call them.
 */
const apiOnlyOperationAccess: CMSOperationAccess = ({ req }) => isService(req.user, "commerce:write");

export const staffOperationAccess: CMSOperationAccess = ({ req }) => isStaff(req.user);

const publicOperationAccess: CMSOperationAccess = () => true;

/** A customer through `apps/api` reads their own file, which the handler checks; a staff member reads any. */
const fileDownloadOperationAccess: CMSOperationAccess = ({ req }) =>
  isStaff(req.user) || isService(req.user, "commerce:write");

const BYTES_PER_MB = 1_024 * 1_024;

/**
 * The most placements one custom order can carry artwork for. The hat model schema sets no bound on its placements
 * (`hat-model.entity.ts`); a cap is printed or embroidered on the front, the back, both sides, the visor and the
 * strap at most, so 8 covers every real model with room to spare.
 */
const MAX_ARTWORK_PLACEMENTS = 8;

/**
 * The body limit of the operations that carry artwork bytes (`customOrders.create`, `customOrders.replaceFile`):
 * every placement's largest allowed file (`customOrderSettingsBounds.maxFileSizeMb`), base64-encoded (4 bytes per
 * 3), plus 1 MB for the rest of the JSON body. Every other operation keeps the 1 MB default.
 */
export const ARTWORK_OPERATION_MAX_BODY_BYTES =
  Math.ceil((MAX_ARTWORK_PLACEMENTS * customOrderSettingsBounds.maxFileSizeMb.maximum * BYTES_PER_MB * 4) / 3)
  + BYTES_PER_MB;

/**
 * Access of the operations that carry artwork bytes. They are mounted apart from the others, with their own body
 * limit, so their access is not part of `cmsOperationAccess`.
 */
export const artworkOperationAccess = {
  customOrders: {
    // The default (`apps/api` for the customer, whose assertion the handler checks).
    create: commerceOperationAccess,
    replaceFile: staffOperationAccess,
  },
} as const satisfies CMSOperationAccessOverrides<typeof cmsOperations>;

/** The body limit of `returns.create`: every photo at its largest, base64-encoded, plus 1 MB for the rest of the body. */
export const RETURN_OPERATION_MAX_BODY_BYTES =
  Math.ceil((orderReturnBounds.photos * orderReturnBounds.photoBytes * 4) / 3) + BYTES_PER_MB;

/** Access of the operation that carries the photos of a return request; mounted apart, as the artwork operations are. */
export const returnPhotoOperationAccess = {
  // The default (`apps/api` for the customer, whose assertion the handler checks).
  returns: { create: commerceOperationAccess, },
} as const satisfies CMSOperationAccessOverrides<typeof cmsOperations>;

export const cmsOperationAccess: CMSOperationAccessOverrides<typeof cmsOperations> = {
  auth: {
    authenticatePassword: apiOnlyOperationAccess,
    cancelChallenge: apiOnlyOperationAccess,
    changePassword: apiOnlyOperationAccess,
    confirmPhoneChange: apiOnlyOperationAccess,
    requestIdentityCode: apiOnlyOperationAccess,
    requestOtp: apiOnlyOperationAccess,
    requestPhoneChange: apiOnlyOperationAccess,
    revokeSessions: apiOnlyOperationAccess,
    setPassword: apiOnlyOperationAccess,
    verifyOtp: apiOnlyOperationAccess,
  },
  catalog: {
    createProductQuick: staffOperationAccess,
    getProductPage: publicOperationAccess,
    listStorefrontFacets: publicOperationAccess,
    listStorefrontProducts: publicOperationAccess,
  },
  content: {
    getArticle: publicOperationAccess,
    getLanding: publicOperationAccess,
    getLegalPage: publicOperationAccess,
    getPage: publicOperationAccess,
    getSiteChrome: publicOperationAccess,
    listArticleCategories: publicOperationAccess,
    listArticles: publicOperationAccess,
  },
  customOrders: {
    // `addAdjustment` and `cancel` are admin-only; the handlers refuse an employee through the lifecycle rules.
    addAdjustment: staffOperationAccess,
    cancel: staffOperationAccess,
    downloadFile: fileDownloadOperationAccess,
    getCatalog: publicOperationAccess,
    getStaffView: staffOperationAccess,
    setTrackingCode: staffOperationAccess,
    transition: staffOperationAccess,
  },
  orders: {
    cancelByStaff: staffOperationAccess,
    getStaffReceipt: staffOperationAccess,
    getStaffView: staffOperationAccess,
    setTrackingCode: staffOperationAccess,
    transition: staffOperationAccess,
  },
  payments: {
    // The API result page reads an attempt for a browser returning from the gateway; no customer token reaches it.
    describeAttempt: paymentVerificationOperationAccess,
    rejectRefund: adminOperationAccess,
    settleRefund: adminOperationAccess,
  },
  returns: {
    // Support only reads the requests: an admin decides, closes and records a refund.
    approve: adminOperationAccess,
    close: adminOperationAccess,
    downloadStaffPhoto: staffOperationAccess,
    getStaffView: staffOperationAccess,
    reject: adminOperationAccess,
  },
  reviews: {
    listForProduct: publicOperationAccess,
    moderate: staffOperationAccess,
    submit: commerceOperationAccess,
  },
  sms: {
    getCredit: adminOperationAccess,
    recordCredit: serviceOperationAccess,
    sendTest: adminOperationAccess,
  },
};
