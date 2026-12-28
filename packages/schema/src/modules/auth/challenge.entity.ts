import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { iranianMobileField, ltrTextField } from "../fields/index";

/** What a code proves. A code is good for its own purpose only. */
export const authChallengePurposes = ["login", "reset-password", "confirm-identity", "change-phone"] as const;

export type AuthChallengePurpose = (typeof authChallengePurposes)[number];

export const authChallengeEntity = defineEntity({
  name: "AuthChallenge",
  fields: {
    token: ltrTextField({ index: true, label: "توکن چالش", required: true, unique: true, }),
    customer: field.relationship({
      nullable: true,
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
    }),
    phone: iranianMobileField({ required: true, }),
    purpose: field.select({
      labels: {
        login: "ورود",
        "reset-password": "بازیابی رمز",
        "confirm-identity": "تأیید هویت",
        "change-phone": "تغییر شماره موبایل",
      },
      payload: { index: true, label: "هدف", },
      values: authChallengePurposes,
    }),
    codeHash: ltrTextField({ label: "هش کد", required: true, }),
    attempts: field.number({ defaultValue: 0, integer: true, minimum: 0, }),
    expiresAt: field.date({
      payload: { index: true, label: "زمان انقضا", },
      required: true,
    }),
    consumedAt: field.date({ nullable: true, }),
  },
});
