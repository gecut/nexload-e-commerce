"use client";

import { Alert, AlertDialog, Button, Card, Chip, Skeleton } from "@heroui/react";
import { useState } from "react";

import { AccountAccessState } from "@/shared/ui/account-access-state";

export function AccountSurface({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <Card className={className}>{children}</Card>;
}

export function AccountAsyncState({ message }: { message: string | null }) {
  if (message?.includes("ابتدا وارد") || message?.includes("وارد حساب")) {
    return <AccountAccessState message={message} />;
  }

  if (message) {
    return (
      <Alert status="danger">
        <Alert.Content>
          <Alert.Title>بارگذاری انجام نشد</Alert.Title>
          <Alert.Description>{message}</Alert.Description>
        </Alert.Content>
      </Alert>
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

export function StatusChip({
  children,
  status,
}: {
  children: React.ReactNode;
  status: "danger" | "default" | "success" | "warning";
}) {
  const color = status === "default" ? "default" : status;

  return (
    <Chip color={color} size="sm" variant="soft">
      <Chip.Label>{children}</Chip.Label>
    </Chip>
  );
}

export type ConfirmActionDialogProps = {
  actionLabel: string;
  description: string;
  isOpen: boolean;
  isPending?: boolean;
  onConfirm: () => Promise<void>;
  onOpenChange: (open: boolean) => void;
  title: string;
};

export function ConfirmActionDialog({
  actionLabel,
  description,
  isOpen,
  isPending = false,
  onConfirm,
  onOpenChange,
  title,
}: ConfirmActionDialogProps) {
  const [error, setError] = useState<string | null>(null);

  return (
    <AlertDialog.Backdrop isDismissable={false} isOpen={isOpen} onOpenChange={onOpenChange}>
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-md">
          <AlertDialog.Header>
            <AlertDialog.Icon status="danger" />
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p className="type-body text-muted">{description}</p>
            {error ? (
              <Alert className="mt-4" status="danger">
                <Alert.Content>
                  <Alert.Description>{error}</Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button isDisabled={isPending} slot="close" variant="tertiary">
              انصراف
            </Button>
            <Button
              isDisabled={isPending}
              onPress={() =>
                void onConfirm().catch(() => setError("عملیات انجام نشد. دوباره تلاش کنید."))
              }
              variant="danger"
            >
              {isPending ? "در حال انجام…" : actionLabel}
            </Button>
          </AlertDialog.Footer>
          <AlertDialog.CloseTrigger />
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
