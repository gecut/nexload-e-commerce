import type { FieldHook } from "payload";

import { homeSectionsProblem, repairHomeSections } from "@repo/schema/content/home-sections-rules";

import { isStaff } from "@/shared/lib";

/**
 * Gives staff a list they can save. A list of an older version of the shop, or of an old version of the page, can miss
 * a section, and the form has no button to add one, so the rule would refuse every save. Only staff get this: the
 * site repairs its own copy and logs it.
 */
export const completeSectionsForStaff: FieldHook = ({ req, value }) => {
  if (!isStaff(req.user) || !Array.isArray(value) || homeSectionsProblem(value) === null) return value as unknown;

  return repairHomeSections(value).sections;
};
