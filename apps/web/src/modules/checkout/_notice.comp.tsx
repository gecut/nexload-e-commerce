import { Button } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";

import { EmptyState, LinkButton } from "@/shared/ui";

export function CheckoutNotice({
  actionHref,
  actionLabel,
  message,
  onAction,
  title,
}: {
  actionHref?: string;
  actionLabel: string;
  message: string | null;
  onAction?: () => void;
  title: string;
}) {
  return (
    <EmptyState
      action={
        actionHref ? (
          <LinkButton href={actionHref} size="lg">
            {actionLabel}
          </LinkButton>
        ) : (
          <Button onPress={onAction} size="lg" variant="primary">
            {actionLabel}
          </Button>
        )
      }
      className="bg-background min-h-112"
      description={message}
      icon={<BagIcon className="size-7" />}
      title={title}
    />
  );
}
