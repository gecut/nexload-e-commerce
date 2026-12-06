import type { CollectionConfig } from "payload";

import { authChallengeEntity } from "@repo/schema/auth/auth-challenge";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, serviceOrAdmin } from "../../shared/lib/principal.access";

export const AuthChallenges: CollectionConfig = {
  slug: "auth-challenges",
  labels: { plural: "چالش‌های احراز هویت", singular: "چالش احراز هویت", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: serviceOrAdmin,
    update: serviceOrAdmin,
  },
  admin: { hidden: true, useAsTitle: "phone", },
  fields: payloadFields(authChallengeEntity).all(),
};
