import { ORPCError } from "@orpc/client";

/** The shop says that nobody is signed in. Any other failure, such as a lost connection, says nothing about the visitor. */
export function isSignedOutError(error: unknown): boolean {
  return error instanceof ORPCError && error.code === "UNAUTHORIZED";
}
