import { isStaff } from "./principal.access";

type StaffUser = { firstName?: string | null; id: number | string; lastName?: string | null; role: "admin" | "employee" };

/** The staff member that a deed names in the history of an order. */
export type StaffActor = { actor: { kind: "staff"; role: StaffUser["role"] }; actorId: string; actorName: string };

/** An active staff user: `isStaff` checks the collection, the role and the status. */
function isStaffUser(user: unknown): user is StaffUser {
  return isStaff(user);
}

/** The acting staff member of a request user; null for anyone else. */
export function staffActor(user: unknown): StaffActor | null {
  if (!isStaffUser(user)) return null;

  return {
    actor: { kind: "staff", role: user.role, },
    actorId: String(user.id),
    actorName: [user.firstName, user.lastName].filter(Boolean).join(" ") || "کارمند",
  };
}
