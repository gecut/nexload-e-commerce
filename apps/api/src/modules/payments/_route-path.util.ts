/** The provider return route of `<callbackUrl>/<attemptId>`, as the payment server builds it: group 1 is the attempt id. */
export function callbackPathPattern (callbackUrl: string): RegExp {
  const base = new URL(callbackUrl).pathname.replace(/\/+$/u, "");
  const escaped = base.replaceAll(/[.*+?^${}()|[\]\\/-]/gu, String.raw`\$&`);

  return new RegExp(`^${escaped}/(\\d{1,12})$`, "u");
}

/** The path of the payment server's `resultUrl`, where the browser lands after every callback. */
export function resultPath (resultUrl: string): string {
  return new URL(resultUrl).pathname;
}
