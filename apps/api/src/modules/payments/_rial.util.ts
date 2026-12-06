import { convertMoney, money } from "@nexload-sdk/persian/money";

// `money` rejects fractional, non-finite and unsafe amounts. It accepts negative amounts, so both functions reject those here.
function assertNonNegative(amount: number): void {
  if (amount < 0) {
    throw new RangeError("Invalid payment amount: expected a non-negative amount.");
  }
}

export function tomanToRial(toman: number): number {
  assertNonNegative(toman);

  return convertMoney(money(toman, "IRT"), "IRR").amount;
}

export function rialToToman(rial: number): number {
  assertNonNegative(rial);

  const amount = money(rial, "IRR");

  if (rial % 10 !== 0) {
    throw new Error("Invalid payment amount returned by gateway: not divisible by 10 Rials.");
  }

  return convertMoney(amount, "IRT").amount;
}
