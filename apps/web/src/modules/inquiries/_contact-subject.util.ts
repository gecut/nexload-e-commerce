import * as z from "zod";

import { inquiryBounds } from "./_bounds.constants";

const subjectSchema = z.string().trim().max(inquiryBounds.subject.maxLength).catch("");

/** The `subject` query value for the contact form: first value only; empty when absent or too long. */
export function contactSubjectFromSearch(
  params: Readonly<Record<string, string | readonly string[] | undefined>>,
): string {
  const raw = params.subject;
  const first = typeof raw === "string" ? raw : raw?.[0];

  return subjectSchema.parse(first);
}
