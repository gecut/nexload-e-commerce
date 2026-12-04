import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { iranianMobileField, ltrTextField } from "../fields/semantic-fields";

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
        signup: "ثبت‌نام",
        "change-password": "تغییر رمز",
        "reset-password": "بازیابی رمز",
      },
      payload: { index: true, label: "هدف", },
      values: [
        "login",
        "signup",
        "change-password",
        "reset-password"
      ] as const,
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

export const requestAuthChallengeSchema = authChallengeEntity.schema(({ pick, }) => pick([
  "phone",
  "purpose"
]));

export const verifyAuthChallengeSchema = authChallengeEntity.schema(({ fields, z, }) => z.object({
  code: z.string().regex(/^\d{6}$/u),
  phone: fields.phone,
  token: fields.token,
}));
