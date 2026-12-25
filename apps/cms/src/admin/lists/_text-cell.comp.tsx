import type { DefaultCellComponentProps } from "payload";

import { DefaultCell } from "@payloadcms/ui";

/**
 * Payload's own cell with a finished text. As the cell of a text field it prints what it gets, and it still is the link
 * of the row when a person moves the column to the front.
 */
export function TextCell({ text, ...props }: DefaultCellComponentProps & { text: string }) {
  const name = "name" in props.field && props.field.name ? props.field.name : "";

  return <DefaultCell {...props} cellData={text} field={{ admin: {}, name, type: "text" }} />;
}
