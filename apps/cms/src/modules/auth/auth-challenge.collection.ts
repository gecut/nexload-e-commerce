import { authChallengeEntity } from "@repo/schema/auth/auth-challenge";

import { serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const AuthChallenges: CollectionConfig = {
  slug: "auth-challenges",
  labels: { plural: "چالش‌های احراز هویت", singular: "چالش احراز هویت", },
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: serviceOrAdmin,
    update: serviceOrAdmin,
  },
  admin: { hidden: true, useAsTitle: "phone", },
  fields: authChallengeEntity.payload.all(),
};
