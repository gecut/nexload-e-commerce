import type {
  CMSOperationAccess,
  CMSOperationAccessOverrides,
} from "@nexload-sdk/payload-operations/server";
import type { cmsOperations } from "@repo/contracts/cms";

type OperationUser = { roles?: string[] };

export const serviceOperationAccess: CMSOperationAccess = ({ req }) => {
  const roles = (req.user as OperationUser | null)?.roles ?? [];
  return roles.includes("service") || roles.includes("admin");
};

const publicOperationAccess: CMSOperationAccess = () => true;

export const cmsOperationAccess: CMSOperationAccessOverrides<typeof cmsOperations> = {
  catalog: {
    getProductPage: publicOperationAccess,
    listStorefrontProducts: publicOperationAccess,
  },
  content: {
    getLanding: publicOperationAccess,
    getPage: publicOperationAccess,
  },
  reviews: {
    listForProduct: publicOperationAccess,
  },
};
