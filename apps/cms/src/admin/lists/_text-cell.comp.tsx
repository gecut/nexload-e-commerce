import type { DefaultCellComponentProps } from "payload";

import { DefaultCell, RenderDefaultCell } from "@payloadcms/ui";

import { NO_VALUE } from "@/shared/lib/staff-format.util";

type TextCellProps = DefaultCellComponentProps & { text: string };

/**
 * Payload's own cell with a finished text. As the cell of a text field it prints what it gets.
 *
 * A column that a person moves to the front opens the row, and Payload decides how: the page in a list, the choice in a
 * list of a drawer, the drawer of the document in a table of related documents. The last two set a class of their own.
 *
 * A dash gets a class, because the theme leaves it out on a card.
 */
export function TextCell({ text, ...props }: TextCellProps) {
  const name = "name" in props.field && props.field.name ? props.field.name : "";
  const cell: DefaultCellComponentProps = {
    ...props,
    cellData: text,
    className: text === NO_VALUE ? "no-value" : props.className,
    field: { admin: {}, name, type: "text" },
  };

  return props.link ? <RenderDefaultCell clientProps={cell} columnIndex={0} isLinkedColumn /> : <DefaultCell {...cell} />;
}
