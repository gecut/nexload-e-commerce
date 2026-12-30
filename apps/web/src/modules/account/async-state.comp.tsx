import type { Ref } from "react";

import { Skeleton } from "@heroui/react";

import { AccountAccessState, StatusMessage } from "@/shared/ui";

import { asksForSignIn } from "./_sign-in-message.util";

export type AccountAsyncStateProps = {
  /** Receives the message container, so a failed page change can focus it. */
  focusRef?: Ref<HTMLDivElement>;
  message: string | null;
};

export function AccountAsyncState({ focusRef, message }: AccountAsyncStateProps) {
  if (message && asksForSignIn(message)) {
    return (
      <div ref={focusRef} tabIndex={-1}>
        <AccountAccessState message={message} />
      </div>
    );
  }

  if (message) {
    return (
      <div ref={focusRef} tabIndex={-1}>
        <StatusMessage title="بارگذاری انجام نشد" tone="danger">
          {message}
        </StatusMessage>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
