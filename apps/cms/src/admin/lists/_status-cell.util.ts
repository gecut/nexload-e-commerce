import type { ClientField, DefaultCellComponentProps } from "payload";

import { match, P } from "ts-pattern";

import { type StatusTone, statusTone } from "@/shared/lib/status-tones.constants";

type StatusCellView = { text: string; tone: StatusTone };

/** What a cell without a value says. */
export const NO_VALUE = "—";

const NOTHING: StatusCellView = { text: NO_VALUE, tone: "neutral" };

function optionText(field: ClientField, value: string): string {
  const options = field.type === "select" ? field.options : [];
  const option = options.find((candidate) => typeof candidate === "object" && candidate.value === value);

  // Every label of the panel is a plain text once the plugin has set the Persian words.
  return typeof option === "object" && typeof option.label === "string" ? option.label : value;
}

/** What the column of a status or of a switch says, and in which colour. */
export function statusCellView({
  cellData,
  collectionSlug,
  field,
}: Pick<DefaultCellComponentProps, "cellData" | "collectionSlug" | "field">): StatusCellView {
  const value: unknown = cellData;
  const name = "name" in field ? field.name : undefined;

  return match({ name, value })
    .returnType<StatusCellView>()
    .with({ value: P.string }, ({ value: status }) => (
      { text: optionText(field, status), tone: statusTone(collectionSlug, status) }
    ))
    .with({ name: "showOnHome", value: true }, () => ({ text: "در صفحه اصلی", tone: "neutral" }))
    .with({ name: "showOnHome", value: false }, () => NOTHING)
    .with({ name: "isDefault", value: true }, () => ({ text: "نشانی پیش‌فرض", tone: "neutral" }))
    .with({ name: "isDefault", value: false }, () => NOTHING)
    .with({ name: "isPrimary", value: true }, () => ({ text: "تصویر اصلی", tone: "neutral" }))
    .with({ name: "isPrimary", value: false }, () => NOTHING)
    .with({ name: "published", value: true }, () => ({ text: "منتشرشده", tone: "success" }))
    .with({ name: "published", value: false }, () => ({ text: "پیش‌نویس", tone: "neutral" }))
    .with({ value: true }, () => ({ text: "فعال", tone: "success" }))
    .with({ value: false }, () => ({ text: "غیرفعال", tone: "neutral" }))
    // The data of a cell is open: null, undefined, or what an older version of the entry has stored.
    .otherwise(() => NOTHING);
}
