import type { UIFieldServerProps } from "payload";

import { staffUsernameHelp } from "@repo/schema/auth/staff";

import { isAdmin, staffLoginTexts } from "@/shared/lib";

/**
 * Stands under the mobile and the password, which Payload draws itself and without a help text. The mobile shows only
 * while an account is made: nobody may read it later. On the own page nobody else needs the new password.
 *
 * An employee does see the mobile on the own page, as an empty box that must be filled to save. Payload hides the box
 * only when the permissions name `username`, and they do not name it for a person who may not create an account. The
 * permissions that arrive here are those of this note, not of `username`, so the role decides, as it does in the
 * `create` rule of the collection.
 */
export function StaffLoginNote({ id, user }: UIFieldServerProps) {
  const isNew = id === undefined;
  const isOwn = !isNew && String(id) === String(user.id);
  const savedAccountText = isOwn && !isAdmin(user) ? staffLoginTexts.mobileToSave : staffLoginTexts.mobile;

  return (
    <div className="field-type staff-login-note">
      <p className="field-description">{isNew ? staffUsernameHelp : savedAccountText}</p>
      {!isOwn && <p className="field-description">{staffLoginTexts.password}</p>}
    </div>
  );
}
