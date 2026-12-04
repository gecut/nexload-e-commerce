import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ORPCError } from "@orpc/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import "server-only";

import { authReturnParam, getSafeReturnUrl } from "@/modules/auth/server";

import { serverApi } from "./api.server";
import { loginRedirect } from "./login-redirect";
import { hasSessionCookie } from "./session-cookies";

export type SessionUser = InferContractRouterOutputs<ApiContract>["auth"]["me"];

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ORPCError && error.code === "UNAUTHORIZED";
}

/** The signed-in user of this request, or `null`. No API call without a session cookie; one `auth.me` per request. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();

  if (!hasSessionCookie(cookieStore.getAll())) return null;

  try {
    return await (await serverApi()).auth.me({});
  } catch (error) {
    // A revoked or expired session is an expected answer, not a failure: the caller shows the signed-out state.
    if (isUnauthorizedError(error)) return null;
    throw error;
  }
});

/** The signed-in user; otherwise redirects to the login page, or to the profile completion page when the profile is incomplete. */
export async function requireSession(returnTo: string): Promise<SessionUser> {
  const user = await getSession();

  if (user === null) redirect(loginRedirect(returnTo));
  if (user.requiresProfileCompletion) {
    redirect(`/auth/complete-profile?${authReturnParam}=${encodeURIComponent(getSafeReturnUrl(returnTo) ?? "/")}`);
  }

  return user;
}
