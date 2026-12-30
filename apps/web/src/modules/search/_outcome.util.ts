import { match } from "ts-pattern";

import { formatNumber } from "@/shared/lib";

import { normalizeSuggestionQuery, type SuggestionState } from "./_suggestions.util";

export const suggestionErrorText = "پیشنهادها الان در دسترس نیست. Enter را بزنید تا همهٔ نتیجه‌ها را ببینید.";

export const notFoundText = (quoted: string) => `برای «${quoted}» چیزی پیدا نشد.`;

/** Whether an outcome belongs to the text that is in the field now; another one waits for its own outcome. */
export const isOutcomeOf = (outcomeQuery: string, raw: string) => outcomeQuery === normalizeSuggestionQuery(raw);

/**
 * The text an outcome quotes. The visitor's raw text only when it is the text the outcome belongs
 * to; while a newer text is still on its way, the outcome quotes its own (normalized) query, so the
 * copy never claims an outcome for text that was not searched and always agrees with its link.
 */
export const quotedText = (outcomeQuery: string, raw: string) => (isOutcomeOf(outcomeQuery, raw) ? raw.trim() : outcomeQuery);

/** What a screen reader hears about the suggestions for the text in the field. */
export function outcomeAnnouncement(state: SuggestionState, raw: string): string {
  return match(state)
    .with({ status: "ready" }, ({ items, query }) => (isOutcomeOf(query, raw) ? `${formatNumber(items.length)} پیشنهاد` : ""))
    // A not-found for an older text is not announced again on every keystroke.
    .with({ status: "empty" }, ({ query }) => (isOutcomeOf(query, raw) ? notFoundText(raw.trim()) : ""))
    .with({ status: "error" }, () => suggestionErrorText)
    .with({ status: "idle" }, { status: "loading" }, () => "")
    .exhaustive();
}
