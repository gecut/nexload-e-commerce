/** A deed of a panel stopped in the browser, before anything was sent. The message is the sentence for staff. */
export class UnsentError extends Error {
  override name = "UnsentError";
}
