import type { UIFieldServerProps } from "payload";

import { staffUsernameHelp } from "@repo/schema/auth/staff";

import { staffLoginTexts } from "@/shared/lib";

/**
 * Stands under the mobile and the password, which Payload draws itself and without a help text. The mobile shows only
 * while an account is made: nobody may read it later. On the own page nobody else needs the new password.
 */
export function StaffLoginNote({ id, user }: UIFieldServerProps) {
  const isNew = id === undefined;
  const isOwn = !isNew && String(id) === String(user.id);

  return (
    <div className="field-type staff-login-note">
      <p className="field-description">{isNew ? staffUsernameHelp : staffLoginTexts.mobile}</p>
      {!isOwn && <p className="field-description">{staffLoginTexts.password}</p>}
    </div>
  );
}
