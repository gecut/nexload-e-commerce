import { formatNumber } from "@/shared/lib";

import { NAME_MAX_LENGTH } from "./name-length.constants";

/** Why the shop would refuse this name of a customer, or `null` when it is right. */
export function customerNameError(firstName: string, lastName: string): null | string {
  const lengths = [firstName.trim().length, lastName.trim().length];

  if (lengths.includes(0)) return "نام و نام خانوادگی را وارد کنید.";
  if (lengths.some((length) => length > NAME_MAX_LENGTH))
    return `نام و نام خانوادگی هر کدام حداکثر ${formatNumber(NAME_MAX_LENGTH)} نویسه است.`;

  return null;
}
