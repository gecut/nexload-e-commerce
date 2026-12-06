import {
  resolveTraceId,
  TRACE_HEADER,
  writeWarn,
} from "@repo/observability";

import type { CMSOperationContract, CMSOperationsTree } from "@nexload-sdk/payload-operations";
import type {
  CMSOperationHandler,
  CMSOperationHandlerContext,
  CMSOperationHandlers,
} from "@nexload-sdk/payload-operations/server";

import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import {
  currentCmsLogger,
  withCmsTrace,
  writeCmsError,
  writeCmsTrace,
} from "./logging.service";

type HandlerTree<T extends CMSOperationsTree> = {
  [TKey in keyof T]: T[TKey] extends CMSOperationContract
    ? CMSOperationHandler<T[TKey]>
    : T[TKey] extends CMSOperationsTree
      ? HandlerTree<T[TKey]>
      : never
};

function operationTraceId (
  context: CMSOperationHandlerContext<CMSOperationContract>
): string {
  return resolveTraceId(context.req.headers.get(TRACE_HEADER));
}

function wrapOperation<T extends CMSOperationContract> (
  handler: CMSOperationHandler<T>,
): CMSOperationHandler<T> {
  return async (context) => {
    const traceId = operationTraceId(context);

    return withCmsTrace(traceId, async () => {
      const startedAt = Date.now();
      const fields = {
        component: "operation",
        durationMs: 0,
        event: "cms.operation",
        operation: context.operation.name,
        path: context.operation.path,
      };

      try {
        const result = await handler(context);
        writeCmsTrace(
          {
            ...fields,
            durationMs: Date.now() - startedAt,
          },
          "CMS operation completed",
        );

        return result;
      } catch (error) {
        const failedFields = { ...fields, durationMs: Date.now() - startedAt, };

        // A declared client error (NOT_FOUND, FORBIDDEN, CONFLICT...) is an expected outcome the
        // caller handles, so the logger skill puts it at warn; error stays for unexpected failures.
        if (isDefinedError(error) && error.status < 500) {
          writeWarn(
            currentCmsLogger("operation"),
            { ...failedFields, outcome: "failure", reason: error.code, status: error.status, },
            "CMS operation rejected",
          );
        } else {
          writeCmsError(failedFields, error, "CMS operation failed");
        }
        throw error;
      }
    });
  };
}

function wrapTree<T extends CMSOperationsTree> (
  tree: HandlerTree<T>,
): HandlerTree<T> {
  const result: Partial<HandlerTree<T>> = {};

  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "function") {
      result[key as keyof T] = wrapOperation(
        value as CMSOperationHandler<CMSOperationContract>,
      ) as unknown as HandlerTree<T>[keyof T];
    } else {
      result[key as keyof T] = wrapTree(
        value as HandlerTree<CMSOperationsTree>,
      ) as unknown as HandlerTree<T>[keyof T];
    }
  }

  return result as HandlerTree<T>;
}

export function instrumentCmsOperationHandlers<T extends CMSOperationsTree> (
  handlers: CMSOperationHandlers<T>,
): CMSOperationHandlers<T> {
  return wrapTree(handlers as HandlerTree<T>) as CMSOperationHandlers<T>;
}
