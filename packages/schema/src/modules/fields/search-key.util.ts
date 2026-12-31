import type { TextField } from "payload";

import * as z from "zod";

import { field } from "@nexload-sdk/payload-schema";
import { toSearchIndexText } from "@nexload-sdk/persian/text";

import type { NativeFieldPayload } from "./_native-payload.types";

export function searchKeyFromField (source: string) {
  return field.native({
    payload: {
      type: "text",
      index: true,
      label: "متن کمکی جست‌وجو",
      admin: { hidden: true, readOnly: true, },
      // The key is derived on the server; no API write may set it.
      access: { update: () => false, },
      hooks: {
        beforeChange: [
          ({ operation, originalDoc, siblingData, }) => {
            const incoming = (siblingData as Record<string, unknown>)[source];
            const stored = (originalDoc as Record<string, unknown> | undefined)?.[source];
            const value = typeof incoming === "string" ? incoming : stored;

            if (typeof value === "string") return toSearchIndexText(value);

            // A partial update that never touched the source must keep the stored key.
            return operation === "update" ? undefined : "";
          }
        ],
      },
    } satisfies NativeFieldPayload<TextField>,
    schema: z.string(),
  });
}
