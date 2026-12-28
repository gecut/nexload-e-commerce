import { defineClientPlugin } from "@nexload-sdk/payload-operations/client";
import { timeoutPlugin } from "@nexload-sdk/payload-operations/plugins/timeout";

/**
 * One timeout for every CMS call, and a longer one for the named operations (`domain.name`). A signal on the call
 * itself could only shorten the shared timeout.
 */
export function operationTimeoutPlugin (options: {
  longMs: number
  longOperations: readonly string[]
  timeoutMs: number
}) {
  const usual = timeoutPlugin({ timeout: options.timeoutMs, });
  const long = timeoutPlugin({ timeout: options.longMs, });

  return defineClientPlugin({
    name: "operation-timeout",
    wrapTransport: (next) => {
      const sendUsual = usual.wrapTransport(next);
      const sendLong = long.wrapTransport(next);

      return (request) => (
        request.operation && options.longOperations.includes(request.operation.name) ? sendLong : sendUsual
      )(request);
    },
  });
}
