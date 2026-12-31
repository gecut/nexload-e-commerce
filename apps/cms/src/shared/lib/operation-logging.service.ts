import { writeWarn } from "@repo/observability";

import type { CMSOperationSettledEvent } from "@nexload-sdk/payload-operations/server";

import { currentCmsLogger, writeCmsError, writeCmsTrace } from "./logging.service";

/** The observer of every operation set, the ones of the payment and SMS plugins included: one line for each call. */
export function logSettledOperation({ code, durationMs, error, operation, status }: CMSOperationSettledEvent): void {
  const fields = {
    component: "operation",
    durationMs,
    event: "cms.operation",
    operation: operation.name,
    path: operation.path,
  };

  if (code === undefined) {
    writeCmsTrace(fields, "CMS operation completed");
  } else if (status < 500) {
    // A declared error, a refused caller or a wrong input is an outcome that the caller handles, so it is no error.
    writeWarn(
      currentCmsLogger("operation"),
      { ...fields, outcome: "failure", reason: code, status, },
      "CMS operation rejected",
    );
  } else {
    writeCmsError(fields, error, "CMS operation failed");
  }
}
