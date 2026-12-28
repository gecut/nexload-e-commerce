import { Button } from "@heroui/react";

import { StatusRegion } from "@/shared/ui";

export type OrderPayActionProps = {
  /** Why the last attempt did not reach the gateway. */
  error: null | string;
  isPending: boolean;
  onPay: () => void;
};

/** The payment of an unpaid order. A refusal is announced and stands right under the button that was pressed. */
export function OrderPayAction({
  error,
  isPending,
  onPay,
}: OrderPayActionProps) {
  return (
    <div>
      <Button
        className="w-full"
        isDisabled={isPending}
        onPress={onPay}
        variant="primary"
      >
        {isPending ? "در حال انتقال…" : "پرداخت سفارش"}
      </Button>
      <StatusRegion
        className={error ? "mt-4" : undefined}
        message={error ? { text: error, tone: "danger" } : null}
      />
    </div>
  );
}
