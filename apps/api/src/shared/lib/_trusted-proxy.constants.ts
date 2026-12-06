export const TRUSTED_PROXY_HEADERS = [
  "",
  "cf-connecting-ip",
  "x-real-ip",
  "x-forwarded-for",
] as const;

export type TrustedProxyHeader = (typeof TRUSTED_PROXY_HEADERS)[number];
