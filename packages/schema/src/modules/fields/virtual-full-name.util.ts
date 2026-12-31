import type { TextField } from "payload";

import * as z from "zod";

import { field } from "@nexload-sdk/payload-schema";

import type { NativeFieldPayload } from "./_native-payload.types";

export function virtualFullNameField () {
  return field.native({
    payload: {
      type: "text",
      virtual: true,
      label: "نام و نام خانوادگی",
      admin: { readOnly: true, },
      hooks: {
        afterRead: [
          ({ siblingData, }) => {
            const firstName
              = typeof siblingData.firstName === "string"
                ? siblingData.firstName.trim()
                : "";
            const lastName
              = typeof siblingData.lastName === "string"
                ? siblingData.lastName.trim()
                : "";

            return (
              [
                firstName,
                lastName
              ].filter(Boolean).join(" ") || "بدون نام"
            );
          }
        ],
      },
    } satisfies NativeFieldPayload<TextField>,
    schema: z.string(),
  });
}
