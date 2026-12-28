import type { CollectionConfig } from "payload";

import { authChallengeEntity } from "@repo/schema/auth/auth-challenge";

import { nobody, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

/** Only the operations of this module write a code, with `overrideAccess: true`: whoever moves one to another phone can sign in there. */
export const AuthChallenges: CollectionConfig = {
  slug: "auth-challenges",
  labels: { plural: "چالش‌های احراز هویت", singular: "چالش احراز هویت", },
  access: {
    create: nobody,
    delete: nobody,
    read: serviceOrAdmin,
    update: nobody,
  },
  admin: { hidden: true, useAsTitle: "phone", },
  fields: payloadFields(authChallengeEntity).all(),
};
