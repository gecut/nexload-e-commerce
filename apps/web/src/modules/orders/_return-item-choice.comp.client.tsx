"use client";

import { FieldError, Label, RadioGroup } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { RadioTile } from "@/shared/ui";

import type { ReturnOptions } from "./_api.types";

type ReturnItem = ReturnOptions["items"][number];

export type ReturnItemChoiceProps = {
  error: string | undefined;
  isDisabled: boolean;
  items: ReturnItem[];
  onChange: (itemId: string) => void;
  refusedItems: Array<{ item: ReturnItem; text: string }>;
  value: string;
};

function ItemName({ item }: { item: ReturnItem }) {
  return (
    <span className="grid min-w-0 gap-1">
      <span className="font-semibold break-words">{item.title}</span>
      {item.variantTitle ? (
        <span className="type-caption text-muted break-words">
          {item.variantTitle}
        </span>
      ) : null}
    </span>
  );
}

/** The item of the request: a choice when more than one can go back, and why each other item cannot. */
export function ReturnItemChoice({
  error,
  isDisabled,
  items,
  onChange,
  refusedItems,
  value,
}: ReturnItemChoiceProps) {
  const [onlyItem] = items;

  return (
    <div className="grid gap-3">
      {items.length === 1 && onlyItem ? (
        <div className="grid gap-2">
          <span className="type-label">کالا</span>
          <ItemName item={onlyItem} />
        </div>
      ) : (
        <RadioGroup
          className="grid gap-2"
          isDisabled={isDisabled}
          isInvalid={Boolean(error)}
          name="return-item"
          onChange={onChange}
          value={value}
        >
          <Label>کدام کالا را بازمی‌گردانید؟</Label>
          {items.map((item) => (
            <RadioTile
              className="bg-surface data-[hovered=true]:not-data-[selected=true]:bg-surface/70 flex items-center justify-between gap-4 p-4"
              key={String(item.id)}
              radius="card"
              value={String(item.id)}
            >
              <ItemName item={item} />
              <span className="type-caption text-muted shrink-0">
                {formatNumber(item.returnableQuantity)} عدد
              </span>
            </RadioTile>
          ))}
          {error ? <FieldError>{error}</FieldError> : null}
        </RadioGroup>
      )}
      {refusedItems.length > 0 ? (
        <ul className="type-caption text-muted grid gap-1">
          {refusedItems.map(({ item, text }) => (
            <li className="break-words" key={String(item.id)}>
              {item.title}
              {item.variantTitle ? `، ${item.variantTitle}` : ""}: {text}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
