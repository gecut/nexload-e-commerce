"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";

import { AuthSubmitButton } from "@/modules/auth";
import { StatusRegion } from "@/shared/ui";

export type ChangeActionsProps = {
  children: ReactNode;
  /** A message about no single field. */
  error: string | undefined;
  isPending: boolean;
  onCancel: () => void;
  pendingLabel: string;
};

/** The foot of a change form: its message, the submit button and the way out. */
export function ChangeActions({
  children,
  error,
  isPending,
  onCancel,
  pendingLabel,
}: ChangeActionsProps) {
  return (
    <div className="grid">
      <StatusRegion
        className={error ? "mb-4" : undefined}
        message={error ? { text: error, tone: "danger" } : null}
      />
      <div className="flex gap-3">
        <AuthSubmitButton
          className="flex-1"
          isPending={isPending}
          pendingLabel={pendingLabel}
          size="lg"
        >
          {children}
        </AuthSubmitButton>
        <Button
          isDisabled={isPending}
          onPress={onCancel}
          size="lg"
          type="button"
          variant="ghost"
        >
          انصراف
        </Button>
      </div>
    </div>
  );
}
