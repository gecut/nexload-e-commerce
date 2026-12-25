import type {
  Access,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
} from "payload";

import { staffEntity } from "@repo/schema/auth/staff";
import { normalizeIranianMobile } from "@repo/schema/semantic-fields";

import { hiddenUnlessAdmin, isAdmin, isStaff, nobody, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export function syncStaffPhoneIdentity({
  data,
}: {
  data?: Record<string, unknown> | null;
}) {
  const submittedPhone = data?.username;

  if (typeof submittedPhone === "string") {
    const normalized = normalizeIranianMobile(submittedPhone);

    return { ...data, username: normalized };
  }

  return data;
}

const syncPhoneIdentity: CollectionBeforeValidateHook = (args) =>
  syncStaffPhoneIdentity(args);

export function normalizeStaffLoginData<T extends Record<string, unknown>>(
  data: T,
): T {
  if (typeof data.username !== "string") return data;

  return {
    ...data,
    username: normalizeIranianMobile(data.username),
  };
}

const normalizePhoneLogin: CollectionBeforeOperationHook<"staff"> = ({
  args,
  operation,
}) => {
  if (operation !== "login") return args;

  return {
    ...args,
    data: normalizeStaffLoginData(args.data),
  };
};

const adminOrFirstStaff: Access = async ({ req }) => {
  if (isAdmin(req.user)) return true;
  const existing = await req.payload.count({
    collection: "staff",
    overrideAccess: true,
    req,
  });

  return existing.totalDocs === 0;
};

export const Staff: CollectionConfig = {
  slug: "staff",
  auth: {
    loginWithUsername: {
      allowEmailLogin: false,
      requireEmail: false,
      requireUsername: true,
    },
    lockTime: 15 * 60 * 1_000,
    maxLoginAttempts: 5,
  },
  labels: { plural: "کارکنان", singular: "کارمند" },
  defaultSort: "lastName",
  access: {
    admin: ({ req }) => isStaff(req.user),
    create: adminOrFirstStaff,
    delete: nobody,
    read: staffOnly,
    update: ({ req }) => {
      if (isAdmin(req.user)) return true;

      return isStaff(req.user) ? { id: { equals: req.user?.id } } : false;
    },
  },
  admin: {
    defaultColumns: ["fullName", "username", "role", "status", "updatedAt"],
    hidden: hiddenUnlessAdmin,
    listSearchableFields: ["firstName", "lastName", "username"],
    useAsTitle: "fullName",
  },
  fields: payloadFields(staffEntity).all(),
  // `fullName` is made of these two. A box that names a person asks for the title alone, and would show «بدون نام».
  forceSelect: { firstName: true, lastName: true },
  hooks: {
    beforeOperation: [normalizePhoneLogin],
    beforeValidate: [syncPhoneIdentity],
  },
};
