import type { AdminView } from "./admin-view.util";

export const reportViews: Record<string, AdminView> = {
  notifications: {
    form: [
      { sidebar: ["type", "readAt", "createdAt"] },
      "title",
      "body",
      "customer",
      ["order", "customOrder"],
      { technical: ["actionUrl", "routeKey", "eventKey", "metadata"] },
    ],
    list: { columns: ["title", "type", "customer", "readAt", "createdAt"] },
  },
  "payment-events": {
    form: [{ sidebar: ["dispatchedAt", "tries"] }, "name", "invoice", "lastError", { technical: ["payload"] }],
    list: { columns: ["name", "invoice", "dispatchedAt", "tries"] },
  },
  "payment-tasks": {
    form: [
      { sidebar: ["status", "tries", "runAfter", "claimedAt"] },
      "retryAction",
      "kind",
      "attempt",
      "lastError",
      { technical: ["payload", "result"] },
    ],
    list: { columns: ["id", "status", "kind", "updatedAt", "tries"] },
  },
  "payment-verifications": {
    form: [
      { sidebar: ["outcome", "receivedAt"] },
      "attempt",
      "provider",
      "verifiedAmount",
      "refNumber",
      "cardMasked",
      { technical: ["authority", "providerData", "successKey"] },
    ],
    list: { columns: ["id", "outcome", "provider", "receivedAt"], search: ["refNumber"] },
  },
  "sms-messages": {
    form: [
      { sidebar: ["status", "tries", "sentAt"] },
      "retryAction",
      "receptor",
      "template",
      "lastError",
      "provider",
      "providerType",
      {
        technical: [
          "tokens",
          "sensitive",
          "mode",
          "heldTries",
          "claims",
          "nextAttemptAt",
          "claimedAt",
          "expiresAt",
          "providerMessageId",
          "providerData",
        ],
      },
    ],
    list: {
      columns: ["receptor", "status", "template", "createdAt", "tries"],
      tabs: ["queued", "sent", "failed"],
    },
  },
};
