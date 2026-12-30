import { formatNumber } from "@/shared/lib";

import { passwordLength } from "./password-length.constants";

/** What a password must be, to read before it is typed. */
export const passwordRule = `رمز عبور باید حداقل ${formatNumber(passwordLength.min)} کاراکتر باشد.`;

/** Why this cannot be a password of the shop, or `null` when it can. */
export function passwordError(password: string): null | string {
  if (password.length < passwordLength.min) return passwordRule;
  if (password.length > passwordLength.max) return `رمز عبور حداکثر ${formatNumber(passwordLength.max)} کاراکتر است.`;

  return null;
}
