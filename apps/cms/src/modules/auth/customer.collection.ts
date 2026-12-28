import type { CollectionConfig } from "payload";

import { customerEntity } from "@repo/schema/auth/customer";

import { hiddenUnlessStaff, nobody, ownCustomerRecord, serviceOrStaff, staffListSearch } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { omitUnchangedSignInFields, withPhoneValidation } from "./_sign-in-fields.service";
import {
  bumpSessionVersionOnLeavingActive,
  omitSessionVersionOnUpdate,
  withSessionVersionValidation,
} from "./session-version.service";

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
    description: "مشتریان فروشگاه. برای پیدا کردن هر مشتری، شماره موبایل یا نام او را جست‌وجو کنید.",
    hidden: hiddenUnlessStaff,
    useAsTitle: "phone",
  },
  fields: withPhoneValidation(withSessionVersionValidation(payloadFields(customerEntity).all())),
  hooks: {
    afterChange: [bumpSessionVersionOnLeavingActive],
    beforeChange: [omitSessionVersionOnUpdate, omitUnchangedSignInFields],
    beforeOperation: [staffListSearch("customers")],
  },
};
