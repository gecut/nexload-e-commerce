import type { Access, FieldAccess, Where } from "payload";

export type CommercePrincipal = {
  active?: boolean
  collection?: string
  id: number | string
  role?: "admin" | "employee"
  scopes?: string[]
  status?: "active" | "disabled" | "locked"
};

function principal(reqUser: unknown): CommercePrincipal | null {
  if (!reqUser || typeof reqUser !== "object" || !("id" in reqUser)) return null;

  return reqUser as CommercePrincipal;
}

export function isAdmin(user: unknown): boolean {
  const value = principal(user);

  return value?.collection === "staff"
    && value.role === "admin"
    && value.status !== "disabled";
}

export function isStaff(user: unknown): boolean {
  const value = principal(user);

  return value?.collection === "staff"
    && (value.role === "admin" || value.role === "employee")
    && value.status !== "disabled";
}

export function isCustomer(user: unknown): boolean {
  const value = principal(user);

  return value?.collection === "customers"
    && value.status === "active";
}

export function isService(user: unknown, scope?: string): boolean {
  const value = principal(user);

  if (value?.collection !== "service-accounts" || value.active !== true) return false;

  return scope ? Boolean(value.scopes?.includes(scope)) : true;
}

export const publicRead: Access = () => true;
export const authenticated: Access = ({ req }) => Boolean(principal(req.user));
export const adminOnly: Access = ({ req }) => isAdmin(req.user);
export const staffOnly: Access = ({ req }) => isStaff(req.user);
/** Denies every request, including admins: the record is immutable once written, or is only changed through `overrideAccess: true`. */
export const nobody: Access = () => false;
/** Field access for a value only staff may write. */
export const staffOnlyField: FieldAccess = ({ req }) => isStaff(req.user);
/** Field access for a value only the server writes (through `overrideAccess: true` or a hook). */
export const serverOnlyField: FieldAccess = () => false;
/** Admin sidebar visibility: hides a collection from everyone who is not staff. */
export const hiddenUnlessStaff = ({ user }: { user: unknown }): boolean => !isStaff(user);
/** Admin sidebar visibility: hides a collection from everyone who is not an admin. */
export const hiddenUnlessAdmin = ({ user }: { user: unknown }): boolean => !isAdmin(user);
export const serviceOrAdmin: Access = ({ req }) =>
  isAdmin(req.user) || isService(req.user);
export const serviceOrStaff: Access = ({ req }) =>
  isStaff(req.user) || isService(req.user);

export const ownCustomerRecord: Access = ({ req }) => {
  const user = principal(req.user);

  if (!user) return false;
  if (isStaff(user) || isService(user)) return true;

  return isCustomer(user) ? { id: { equals: user.id, }, } : false;
};

export const ownerOrPrivileged = (ownerField: string): Access => ({ req }) => {
  const user = principal(req.user);

  if (!user) return false;
  if (isStaff(user) || isService(user)) return true;

  return isCustomer(user) ? { [ownerField]: { equals: user.id, }, } : false;
};

export const ownerThroughOrPrivileged = (ownerPath: string): Access => ({ req }) => {
  const user = principal(req.user);

  if (!user) return false;
  if (isStaff(user) || isService(user)) return true;

  return isCustomer(user) ? { [ownerPath]: { equals: user.id, }, } : false;
};

export function publishedOrStaff(
  fieldName: string,
  publishedValue: string | boolean,
  serviceScope = "catalog:read",
): Access {
  return ({ req }) => {
    if (isStaff(req.user) || isService(req.user, serviceScope)) return true;

    return {
      [fieldName]: { equals: publishedValue, },
    } satisfies Where;
  };
}
