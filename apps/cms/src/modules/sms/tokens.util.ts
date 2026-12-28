import type { SmsTemplateKey, SmsTokens } from "@repo/schema/notifications/sms-template";

import { match, P } from "ts-pattern";

import { formatNumber } from "@nexload-sdk/persian/digits";

/** Kavenegar space limits; unverified, see docs/operations/SMS.md. */
export const TOKEN10_MAX_SPACES = 4;
export const TOKEN20_MAX_SPACES = 8;

const TOKEN_MAX_LENGTH = 60;
const ZERO_WIDTH_NON_JOINER = "\u200C";
const EMPTY_TOKEN = "-";

type TokenKind = "plain" | "spaced10" | "spaced20";

// Templates whose only value is the order number.
const ORDER_NUMBER_KEYS = [
  "admin-new-return",
  "admin-order-cancelled",
  "custom-order-deposit-paid",
  "order-cancelled",
  "order-delivered",
  "order-expired",
  "order-placed",
  "order-processing",
  "payment-confirmed",
  "payment-not-accepted",
  "return-approved",
  "return-rejected",
] as const satisfies readonly SmsTemplateKey[];

// Templates that carry the order number and an amount.
const ORDER_AMOUNT_KEYS = [
  "admin-new-order",
  "admin-refund-required",
  "custom-order-balance-ready",
  "refund-issued",
] as const satisfies readonly SmsTemplateKey[];

export type SmsTokenData =
  /** `change` is the word for what was changed, such as «رمز». */
  | { change: string; key: Extract<SmsTemplateKey, "account-changed"> }
  | { code: string; key: Extract<SmsTemplateKey, "otp"> }
  | { key: (typeof ORDER_NUMBER_KEYS)[number]; orderNumber: string }
  | { carrier: string; key: Extract<SmsTemplateKey, "custom-order-shipped" | "order-shipped">; orderNumber: string; trackingCode: string | null }
  | { amount: number; key: (typeof ORDER_AMOUNT_KEYS)[number]; orderNumber: string }
  | { key: Extract<SmsTemplateKey, "admin-low-stock">; productName: string; quantity: number }
  | { key: Extract<SmsTemplateKey, "back-in-stock">; productTitle: string; variantTitle: string }
  | { failedCount: number; key: Extract<SmsTemplateKey, "admin-sms-failing"> }
  | { key: Extract<SmsTemplateKey, "admin-new-inquiry">; senderName: string };

const keepSpaces = (
  text: string, maxSpaces: number
): string => text.split(" ").slice(0, maxSpaces + 1)
  .join(" ");

export function sanitizeToken(
  value: string, kind: TokenKind
): string {
  const collapsed = value.replace(/\s+/gu, " ").trim();
  const shaped = match(kind)
    .with("plain", () => collapsed.replaceAll(" ", ZERO_WIDTH_NON_JOINER))
    .with("spaced10", () => keepSpaces(collapsed, TOKEN10_MAX_SPACES))
    .with("spaced20", () => keepSpaces(collapsed, TOKEN20_MAX_SPACES))
    .exhaustive();

  return shaped.slice(0, TOKEN_MAX_LENGTH).trim();
}

/** Kavenegar refuses an empty token, so an empty value is sent as a dash. */
const token = (
  value: string, kind: TokenKind
): string => sanitizeToken(value, kind) || EMPTY_TOKEN;

const numberToken = (value: number): string => token(formatNumber(value), "plain");

export function buildSmsTokens(data: SmsTokenData): SmsTokens {
  return match(data)
    .with({ key: "otp" }, ({ code }) => ({ token: token(code, "plain") }))
    .with({ key: "account-changed" }, ({ change }) => ({ token: token(change, "plain") }))
    .with(
      { key: P.union(...ORDER_NUMBER_KEYS) },
      ({ orderNumber }) => ({ token: token(orderNumber, "plain") })
    )
    .with({ key: P.union("custom-order-shipped", "order-shipped") }, ({ carrier, orderNumber, trackingCode }) => ({
      token: token(orderNumber, "plain"),
      token10: token(carrier, "spaced10"),
      token2: trackingCode === null ? EMPTY_TOKEN : token(trackingCode, "plain"),
    }))
    .with(
      { key: P.union(...ORDER_AMOUNT_KEYS) },
      ({ amount, orderNumber }) => ({
        token: token(orderNumber, "plain"),
        token2: numberToken(amount),
      })
    )
    // `token` is required by the provider; this template uses only token10 and token2.
    .with({ key: "admin-low-stock" }, ({ productName, quantity }) => ({
      token: EMPTY_TOKEN,
      token10: token(productName, "spaced10"),
      token2: numberToken(quantity),
    }))
    // `token` is required by the provider; this template uses only token10 and token20.
    .with({ key: "back-in-stock" }, ({ productTitle, variantTitle }) => ({
      token: EMPTY_TOKEN,
      token10: token(productTitle, "spaced10"),
      token20: token(variantTitle, "spaced20"),
    }))
    .with({ key: "admin-sms-failing" }, ({ failedCount }) => ({ token: numberToken(failedCount) }))
    // `token` is required by the provider; this template uses only token10.
    .with({ key: "admin-new-inquiry" }, ({ senderName }) => ({
      token: EMPTY_TOKEN,
      token10: token(senderName, "spaced10"),
    }))
    .exhaustive();
}
