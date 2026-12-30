/** What a press on the button of a discount field does. */
export type DiscountAction = "apply" | "change" | "remove";

export type DiscountStep = {
  action: DiscountAction;
  /** False when there is nothing to apply and nothing to take off. */
  canSubmit: boolean;
  /** The code to ask for; null asks for the amounts without a code. */
  code: null | string;
};

/** The one rule of the discount fields: an applied code goes when the field is empty or still holds it. */
export function discountStep(input: string, appliedCode: null | string): DiscountStep {
  const typed = input.trim();

  if (appliedCode === null) return { action: "apply", canSubmit: typed !== "", code: typed || null };
  if (typed === "" || typed === appliedCode) return { action: "remove", canSubmit: true, code: null };

  return { action: "change", canSubmit: true, code: typed };
}
