"use client";

import { Alert, AlertDialog, Button, Card, Chip, Skeleton } from "@heroui/react";
import { useState } from "react";

import { AccountAccessState } from "@/shared/ui/account-access-state";
import { ArrowLeftIcon, CheckIcon } from "@/shared/ui/icons";

export function AccountPageHeader({
  action,
  description,
  eyebrow,
  title,
}: {
  action?: React.ReactNode;
  description?: string;
  eyebrow?: string;
  title: string;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="text-xs font-bold text-accent">{eyebrow}</p> : null}
        <h1 className="mt-1 text-2xl font-black md:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function AccountSurface({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Card className={`border border-border bg-surface text-surface-foreground shadow-none ${className}`}>{children}</Card>;
}

export function AccountAsyncState({ message }: { message: string | null }) {
  if (message?.includes("ابتدا وارد") || message?.includes("وارد حساب")) {
    return <AccountAccessState message={message} />;
  }
  if (message) {
    return <Alert status="danger"><Alert.Content><Alert.Title>بارگذاری انجام نشد</Alert.Title><Alert.Description>{message}</Alert.Description></Alert.Content></Alert>;
  }
  return <div className="grid gap-4"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div>;
}

export function AccountEmptyState({
  action,
  description,
  title,
}: {
  action?: React.ReactNode;
  description: string;
  title: string;
}) {
  return <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-10 text-center"><CheckIcon className="size-6 text-accent" /><h2 className="text-lg font-black">{title}</h2><p className="text-sm leading-7 text-muted">{description}</p>{action ? <div className="mt-2">{action}</div> : null}</div>;
}

export function StatusChip({ status, children }: { status: "danger" | "default" | "success" | "warning"; children: React.ReactNode }) {
  return <Chip color={status === "default" ? "default" : status} size="sm" variant="soft"><Chip.Label>{children}</Chip.Label></Chip>;
}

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
  return <AlertDialog.Backdrop isDismissable={false} isKeyboardDismissDisabled={false} isOpen={isOpen} onOpenChange={onOpenChange}><AlertDialog.Container><AlertDialog.Dialog className="sm:max-w-md"><AlertDialog.Header><AlertDialog.Icon status="danger" /><AlertDialog.Heading>{title}</AlertDialog.Heading></AlertDialog.Header><AlertDialog.Body><p className="text-sm leading-7 text-muted">{description}</p>{error ? <Alert className="mt-4" status="danger"><Alert.Content><Alert.Description>{error}</Alert.Description></Alert.Content></Alert> : null}</AlertDialog.Body><AlertDialog.Footer><Button isDisabled={isPending} slot="close" variant="tertiary">انصراف</Button><Button isDisabled={isPending} onPress={() => void onConfirm().catch(() => setError("عملیات انجام نشد. دوباره تلاش کنید."))} variant="danger">{isPending ? "در حال انجام…" : actionLabel}</Button></AlertDialog.Footer><AlertDialog.CloseTrigger /></AlertDialog.Dialog></AlertDialog.Container></AlertDialog.Backdrop>;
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

export function ProfilePagination({
  currentPage,
  onPageChange,
  totalPages,
}: {
  currentPage: number;
  onPageChange: (page: number) => void;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const pages = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  return <nav aria-label="صفحه‌بندی" className="mt-8 flex flex-wrap items-center justify-center gap-2"><Button aria-label="صفحه قبل" isDisabled={currentPage <= 1} isIconOnly onPress={() => onPageChange(Math.max(1, currentPage - 1))} size="sm" variant="outline"><ArrowLeftIcon className="size-4 rotate-180" /></Button>{pages.map((page, index) => { const previous = pages[index - 1]; return <span key={page} className="contents">{previous !== undefined && page - previous > 1 ? <span className="px-1 text-muted">…</span> : null}<Button aria-current={page === currentPage ? "page" : undefined} isIconOnly onPress={() => onPageChange(page)} size="sm" variant={page === currentPage ? "primary" : "outline"}>{page.toLocaleString("fa-IR")}</Button></span>; })}<Button aria-label="صفحه بعد" isDisabled={currentPage >= totalPages} isIconOnly onPress={() => onPageChange(Math.min(totalPages, currentPage + 1))} size="sm" variant="outline"><ArrowLeftIcon className="size-4" /></Button></nav>;
}
