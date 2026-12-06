import type { cmsOperations } from "@repo/contracts/cms";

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

export const staffOperationAccess: CMSOperationAccess = ({ req }) => isStaff(req.user);

const publicOperationAccess: CMSOperationAccess = () => true;

export const cmsOperationAccess: CMSOperationAccessOverrides<typeof cmsOperations> = {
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
    getStaffView: staffOperationAccess,
    setTrackingCode: staffOperationAccess,
    transition: staffOperationAccess,
  },
  payments: {
    listStaleVerifications: paymentVerificationOperationAccess,
    prepareVerification: paymentVerificationOperationAccess,
    recordGatewayFailure: paymentVerificationOperationAccess,
    recordVerification: paymentVerificationOperationAccess,
    rejectRefund: adminOperationAccess,
    settleRefund: adminOperationAccess,
  },
  reviews: {
    listForProduct: publicOperationAccess,
    moderate: staffOperationAccess,
    submit: commerceOperationAccess,
  },
  sms: {
    getCredit: adminOperationAccess,
    sendTest: adminOperationAccess,
  },
};
