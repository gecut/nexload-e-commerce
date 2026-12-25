import type { Field } from "payload";

import { createEditor, defineEditorPreset, type EditorPreset } from "@nexload-sdk/payload-editor";

import { mapFields } from "./_map-fields.util";

/** `short` is for an answer of a few sentences, `long` for the text of a page. */
export type ShopEditorPreset = "long" | "short";

/*
 * Links lead to an address only: the storefront prints a link to another entry, and an entry inside a text, wrongly.
 * What a staff member does not find here, such as italic letters or a line, is left out on purpose.
 */
const short = defineEditorPreset({
  features: {
    bold: true,
    fixedToolbar: true,
    inlineToolbar: true,
    link: { allowedCollections: [], maxDepth: 1 },
    orderedList: true,
    paragraph: true,
    unorderedList: true,
  },
});

const long = defineEditorPreset({
  features: {
    ...short.features,
    blockquote: true,
    heading: { sizes: ["h2", "h3"] },
    upload: { allowedCollections: ["media"], maxDepth: 1 },
  },
});

const presets: Record<ShopEditorPreset, EditorPreset> = { long, short };

/** The only place that makes an editor for the panel. */
export function createShopEditor(preset: ShopEditorPreset): ReturnType<typeof createEditor> {
  return createEditor({ preset: presets[preset] });
}

export function configureRichTextEditor(
  fields: Field[],
  fieldName: string,
  preset: ShopEditorPreset,
): Field[] {
  return mapFields(fields, (field) => (
    field.type === "richText" && field.name === fieldName
      ? { ...field, editor: createShopEditor(preset) }
      : field
  ));
}
