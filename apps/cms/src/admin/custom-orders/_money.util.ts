import { formatMoney, money } from "@nexload-sdk/persian/money";

/** A stored toman amount as Persian money text, the one money format every section of the panel uses. */
export function formatToman(amount: number): string {
  return formatMoney(money(amount, "IRT")) ?? String(amount);
}
