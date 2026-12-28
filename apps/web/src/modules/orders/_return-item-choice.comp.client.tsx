"use client";

import { FieldError, Label, RadioGroup } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { RadioTile } from "@/shared/ui";

import type { ReturnOptions } from "./_api.types";

import { itemRefusalText, returnableItems } from "./_return-draft.util";

export type ReturnItemChoiceProps = {
  error: string | undefined;
  isDisabled: boolean;
  onChange: (itemId: string) => void;
  options: ReturnOptions;
  value: string;
};

function ItemName({ item }: { item: ReturnOptions["items"][number] }) {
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
  onChange,
  options,
  value,
}: ReturnItemChoiceProps) {
  const items = returnableItems(options);
  const refused = options.items.filter((item) => item.refusal !== null);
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
      {refused.length > 0 ? (
        <ul className="type-caption text-muted grid gap-1">
          {refused.map((item) => (
            <li className="break-words" key={String(item.id)}>
              {item.title}
              {item.variantTitle ? `، ${item.variantTitle}` : ""}:{" "}
              {item.refusal ? itemRefusalText(item.refusal) : ""}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
