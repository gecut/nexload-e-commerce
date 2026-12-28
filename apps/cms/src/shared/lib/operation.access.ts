import type { cmsOperations } from "@repo/contracts/cms";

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

const BYTES_PER_MB = 1_024 * 1_024;

/** The body limit of `returns.create`: every photo at its largest, base64-encoded, plus 1 MB for the rest of the body. */
export const RETURN_OPERATION_MAX_BODY_BYTES =
  Math.ceil((orderReturnBounds.photos * orderReturnBounds.photoBytes * 4) / 3) + BYTES_PER_MB;

/** Access of the operation that carries the photos of a return request; mounted apart, with its own body limit. */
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
