import type { Field, RichTextField } from "payload";

import { createEditor, defineEditorPreset, type EditorPreset } from "@nexload-sdk/payload-editor";

import { editorTranslations } from "./_admin-translations.constants";
import { headingSizes, keepHeadingSizes } from "./_heading-sizes.before-validate";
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
    heading: { sizes: [...headingSizes] },
    upload: { allowedCollections: ["media"], maxDepth: 1 },
  },
});

const presets: Record<ShopEditorPreset, EditorPreset> = { long, short };

/**
 * The only place that makes an editor for the panel. Payload merges the `i18n` of the adapter after the editor has put
 * its own words into the config, so the shop's words win only from here. One editor made elsewhere brings the old back.
 */
export function createShopEditor(preset: ShopEditorPreset): ReturnType<typeof createEditor> {
  const createAdapter = createEditor({ preset: presets[preset] });

  return async (options) => ({ ...await createAdapter(options), i18n: { fa: { lexical: editorTranslations } } });
}

function withEditor(field: RichTextField, preset: ShopEditorPreset): RichTextField {
  const editor = createShopEditor(preset);

  if (preset === "short") return { ...field, editor };

  const beforeValidate = [...field.hooks?.beforeValidate ?? [], keepHeadingSizes];

  return { ...field, editor, hooks: { ...field.hooks, beforeValidate } };
}

export function configureRichTextEditor(
  fields: Field[],
  fieldName: string,
  preset: ShopEditorPreset,
): Field[] {
  return mapFields(fields, (field) => (
    field.type === "richText" && field.name === fieldName ? withEditor(field, preset) : field
  ));
}
