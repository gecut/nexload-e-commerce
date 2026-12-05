import { z } from "zod";

/** Longest subject the inquiry entity accepts. */
const SUBJECT_MAX_LENGTH = 180;

const subjectSchema = z.string().trim().max(SUBJECT_MAX_LENGTH).catch("");

/** The `subject` query value for the contact form: first value only; empty when absent or too long. */
export function contactSubjectFromSearch(
  params: Readonly<Record<string, string | readonly string[] | undefined>>,
): string {
  const raw = params.subject;
  const first = typeof raw === "string" ? raw : raw?.[0];

  return subjectSchema.parse(first);
}
