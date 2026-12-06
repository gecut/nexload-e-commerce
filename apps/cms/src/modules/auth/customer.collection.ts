import type { CollectionConfig } from "payload";

import { customerEntity } from "@repo/schema/auth/customer";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { hiddenUnlessStaff, nobody, ownCustomerRecord, serviceOrStaff } from "../../shared/lib/principal.access";
import {
  bumpSessionVersionOnLeavingActive,
  omitSessionVersionOnUpdate,
  withSessionVersionValidation,
} from "./session-version";

export const Customers: CollectionConfig = {
  slug: "customers",
  labels: { plural: "مشتریان", singular: "مشتری" },
  defaultSort: "-createdAt",
  access: {
    admin: () => false,
    create: serviceOrStaff,
    delete: nobody,
    read: ownCustomerRecord,
    update: ownCustomerRecord,
  },
  admin: {
    defaultColumns: [
      "fullName",
      "phone",
      "status",
      "phoneVerifiedAt",
      "createdAt",
    ],
    group: "فروش و سفارش",
    hidden: hiddenUnlessStaff,
    listSearchableFields: ["firstName", "lastName", "phone"],
    useAsTitle: "phone",
  },
  fields: withSessionVersionValidation(payloadFields(customerEntity).all()),
  hooks: {
    afterChange: [bumpSessionVersionOnLeavingActive],
    beforeChange: [omitSessionVersionOnUpdate],
  },
};
