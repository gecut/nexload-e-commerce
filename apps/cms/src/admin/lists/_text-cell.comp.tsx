import type { DefaultCellComponentProps } from "payload";

import { DefaultCell, RenderDefaultCell } from "@payloadcms/ui";

type TextCellProps = DefaultCellComponentProps & { text: string };

/**
 * Payload's own cell with a finished text. As the cell of a text field it prints what it gets.
 *
 * A column that a person moves to the front opens the row, and Payload decides how: the page in a list, the choice in a
 * list of a drawer, the drawer of the document in a table of related documents. The last two set a class of their own.
 */
export function TextCell({ text, ...props }: TextCellProps) {
  const name = "name" in props.field && props.field.name ? props.field.name : "";
  const cell: DefaultCellComponentProps = { ...props, cellData: text, field: { admin: {}, name, type: "text" } };

  return props.link ? <RenderDefaultCell clientProps={cell} columnIndex={0} isLinkedColumn /> : <DefaultCell {...cell} />;
}
