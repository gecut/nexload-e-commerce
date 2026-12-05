"use client";

import type { SkippedCartItem } from "@repo/contracts/cms";

import { Button } from "@heroui/react";

import { StatusMessage } from "@/shared/ui/status-message";

export type SkippedCartNoticeProps = {
  items: readonly SkippedCartItem[];
  onContinue: () => void;
};

/** Shown after sign-in when the guest cart merge skipped or reduced lines; navigation waits for «ادامه». */
export function SkippedCartNotice({ items, onContinue }: SkippedCartNoticeProps) {
  return (
    <div className="space-y-4">
      <StatusMessage tone="info">
        <p>برخی کالاهای سبد قبلی شما موجود نبود و به سبد اضافه نشد.</p>
        <ul className="mt-2 list-disc ps-5">
          {items.map((item) => (
            <li key={item.variantId}>{item.title}</li>
          ))}
        </ul>
      </StatusMessage>
      <Button className="w-full" onPress={onContinue} variant="primary">
        ادامه
      </Button>
    </div>
  );
}
