// Shared by `logging.ts` and `logging.browser.ts`; it must stay free of `server-only` imports.

/** `value` when it is a short identifier safe to log as a field, otherwise `undefined`. */
export function validBrowserToken (value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;

  return /^[A-Za-z0-9][A-Za-z0-9._~-]{0,127}$/u.test(value)
    ? value
    : undefined;
}
