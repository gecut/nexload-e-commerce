import { Button } from "@heroui/react";

import { StatusMessage } from "@/shared/ui/status-message";

export type CartLoadErrorProps = {
  className?: string;
  onRetry: () => void;
};

/** The cart never loaded: say so and offer a retry instead of an empty cart. */
export function CartLoadError({ className, onRetry }: CartLoadErrorProps) {
  return (
    <div className={className}>
      <StatusMessage tone="danger">سبد خرید بارگذاری نشد.</StatusMessage>
      <Button onPress={onRetry} variant="secondary">
        تلاش دوباره
      </Button>
    </div>
  );
}
