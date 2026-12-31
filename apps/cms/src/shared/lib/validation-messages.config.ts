import * as z from "zod";
import { fa } from "zod/locales";

import { persianIssueMessage } from "./_validation-messages.util";

/**
 * Zod keeps this setting once per process, so it also reaches the schemas of `packages/schema` and of the SDK. A
 * schema's own message comes first, then the sentences of the copy file, then zod's Persian locale.
 */
export function configurePersianValidation(): void {
  z.config({ ...fa(), customError: persianIssueMessage });
}
