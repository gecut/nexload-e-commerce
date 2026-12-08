import { Money } from "@/shared/ui";

export type SignedMoneyProps = {
  amount: number;
};

/** Formats a signed adjustment amount with an explicit `+` or `−` prefix. */
export function SignedMoney({ amount }: SignedMoneyProps) {
  if (amount > 0) {
    return (
      <>
        + <Money amount={amount} />
      </>
    );
  }

  return (
    <>
      − <Money amount={Math.abs(amount)} />
    </>
  );
}
