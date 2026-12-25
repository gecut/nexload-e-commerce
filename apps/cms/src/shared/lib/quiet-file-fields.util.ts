import type { Field, TextFieldSingleValidation } from "payload";

/**
 * Payload adds the fields of a file after the plugins ran and merges a field of the same name into its own. These six
 * say nothing to staff, so the list offers only the name of the file. Without `hidden` the page would have to place them.
 *
 * Payload gives a declared text field the check of a text, and that one would replace its own check of the file type.
 * A collection that takes only some types of file passes that check as `validateType`.
 */
export const quietFileFields = ({ validateType }: { validateType?: TextFieldSingleValidation } = {}): Field[] => ([
  { name: "url", label: "لینک فایل", type: "text" },
  { name: "thumbnailURL", label: "لینک تصویر کوچک", type: "text" },
  { name: "mimeType", label: "نوع فایل", type: "text", ...(validateType && { validate: validateType }) },
  { name: "filesize", label: ({ t }) => t("upload:fileSize"), type: "number" },
  { name: "width", label: ({ t }) => t("upload:width"), type: "number" },
  { name: "height", label: ({ t }) => t("upload:height"), type: "number" },
] satisfies Field[]).map((field) => ({
  ...field,
  admin: { disableListColumn: true, disableListFilter: true, hidden: true },
}));
