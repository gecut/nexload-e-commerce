import { match } from "ts-pattern";

import { formatNumber } from "@nexload-sdk/persian/digits";

import type { SmsTokens } from "./kavenegar-client";

/** Kavenegar space limits; unverified, see docs/operations/SMS.md. */
export const TOKEN10_MAX_SPACES = 4;
export const TOKEN20_MAX_SPACES = 8;

const TOKEN_MAX_LENGTH = 60;
const ZERO_WIDTH_NON_JOINER = "‌";
const EMPTY_TOKEN = "-";

type TokenKind = "plain" | "spaced10" | "spaced20";

export type SmsTokenData =
  | { code: string; key: "otp" }
  | {
    key:
      | "admin-order-cancelled"
      | "order-cancelled"
      | "order-delivered"
      | "order-expired"
      | "order-placed"
      | "order-processing"
      | "payment-confirmed"
      | "payment-not-accepted";
    orderNumber: string;
  }
  | { carrier: string; key: "order-shipped"; orderNumber: string; trackingCode: string | null }
  | { amount: number; key: "admin-new-order" | "admin-refund-required" | "refund-issued"; orderNumber: string }
  | { key: "admin-low-stock"; productName: string; quantity: number }
  | { failedCount: number; key: "admin-sms-failing" }
  | { key: "admin-new-inquiry"; senderName: string };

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
    .with(
      {
        key: "admin-order-cancelled",
      },
      {
        key: "order-cancelled",
      },
      {
        key: "order-delivered",
      },
      {
        key: "order-expired",
      },
      {
        key: "order-placed",
      },
      {
        key: "order-processing",
      },
      {
        key: "payment-confirmed",
      },
      {
        key: "payment-not-accepted",
      },
      ({ orderNumber }) => ({ token: token(orderNumber, "plain") })
    )
    .with({ key: "order-shipped" }, ({ carrier, orderNumber, trackingCode }) => ({
      token: token(orderNumber, "plain"),
      token10: token(carrier, "spaced10"),
      token2: trackingCode === null ? EMPTY_TOKEN : token(trackingCode, "plain"),
    }))
    .with(
      {
        key: "admin-new-order",
      },
      {
        key: "admin-refund-required",
      },
      {
        key: "refund-issued",
      },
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
    .with({ key: "admin-sms-failing" }, ({ failedCount }) => ({ token: numberToken(failedCount) }))
    // `token` is required by the provider; this template uses only token10.
    .with({ key: "admin-new-inquiry" }, ({ senderName }) => ({
      token: EMPTY_TOKEN,
      token10: token(senderName, "spaced10"),
    }))
    .exhaustive();
}
