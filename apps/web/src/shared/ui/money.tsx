import { formatMoney } from "@/shared/lib/format";

export type MoneyProps = {
  amount: number;
};

/** Displays an amount in toman. Attribute and template strings call `formatMoney` directly. */
export function Money({ amount }: MoneyProps) {
  return <>{formatMoney(amount)}</>;
}
