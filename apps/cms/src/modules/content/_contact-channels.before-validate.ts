import type { GlobalBeforeValidateHook } from "payload";

import { normalizeContactHandle } from "@repo/schema/content/contact-channel-handle";
import { contactChannelsRuleError } from "@repo/schema/content/contact-channels";
import { APIError } from "payload";

type Row = Record<string, unknown> & { handle: unknown; kind: unknown };

function isRow(value: unknown): value is Row {
  return typeof value === "object" && value !== null && "kind" in value && "handle" in value;
}

// Rejects a channel list that breaks a rule, then stores every handle in its canonical form.
export const validateContactChannels: GlobalBeforeValidateHook = ({ data, }) => {
  const channels: unknown = data?.channels;

  if (!Array.isArray(channels,)) {
    return data;
  }

  const rows = channels.filter(isRow,);
  const message = contactChannelsRuleError(rows,);

  if (message !== null) {
    throw new APIError(message, 400,);
  }

  // The rule check passed, so every row has a valid kind and a handle that normalizes.
  for (const row of rows) {
    const result = normalizeContactHandle(row.kind as Parameters<typeof normalizeContactHandle>[0], String(row.handle,),);

    if (result.ok) {
      row.handle = result.handle;
    }
  }

  return data;
};
