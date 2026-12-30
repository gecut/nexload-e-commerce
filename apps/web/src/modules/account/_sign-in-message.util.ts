/** Whether a refusal of the shop says that nobody is signed in, so the visitor needs the way to the sign-in and no error. */
export function asksForSignIn(message: string): boolean {
  return message.includes("ابتدا وارد") || message.includes("وارد حساب");
}
