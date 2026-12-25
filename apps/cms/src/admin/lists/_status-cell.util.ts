import type { ClientField, DefaultCellComponentProps } from "payload";

import { match, P } from "ts-pattern";

import { type StatusTone, statusTone } from "@/shared/lib/status-tones.constants";

type StatusCellView = { text: string; tone: StatusTone };

/** What a cell without a value says. */
export const NO_VALUE = "—";

const NOTHING: StatusCellView = { text: NO_VALUE, tone: "neutral" };

const onSwitch = P.union("active", "isActive", "isEnabled");

// Every label of the panel is a plain text once the plugin has set the Persian words.
const ownLabel = (field: ClientField) => ("label" in field && typeof field.label === "string" ? field.label : "بله");

function optionText(field: ClientField, value: string): string {
  const options = field.type === "select" ? field.options : [];
  const option = options.find((candidate) => typeof candidate === "object" && candidate.value === value);

  return typeof option === "object" && typeof option.label === "string" ? option.label : value;
}

/** What the column of a status or of a checkbox says, and in which colour. */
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
    .with({ name: "published", value: true }, () => ({ text: "منتشرشده", tone: "success" }))
    .with({ name: "published", value: false }, () => ({ text: "پیش‌نویس", tone: "neutral" }))
    .with({ name: onSwitch, value: true }, () => ({ text: "فعال", tone: "success" }))
    .with({ name: onSwitch, value: false }, () => ({ text: "غیرفعال", tone: "neutral" }))
    // A card has no heading of the column, so the label itself is the answer.
    .with({ value: true }, () => ({ text: ownLabel(field), tone: "neutral" }))
    // The data of a cell is open: null, undefined, or what an older version of the entry has stored.
    .otherwise(() => NOTHING);
}
