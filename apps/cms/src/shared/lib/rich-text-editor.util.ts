import type { Field, RichTextField } from "payload";

import type {
  EditorFeatureConfig,
  EditorPresetName,
} from "@nexload-sdk/payload-editor";

import { createEditor } from "@nexload-sdk/payload-editor";

/** Relationship and upload policy shared by the root editor and every field editor. */
export const editorFeatures = {
  relationship: {
    allowedCollections: [
      "products",
      "categories",
      "pages",
      "articles",
      "article-categories",
    ],
    maxDepth: 1,
  },
  upload: { allowedCollections: ["media"], maxDepth: 1, },
} as const satisfies EditorFeatureConfig;

export function configureRichTextEditor (
  fields: Field[],
  fieldName: string,
  preset: EditorPresetName
): Field[] {
  return fields.map((field) => configureFieldEditor(
    field, fieldName, preset
  ));
}

function configureFieldEditor(
  field: Field,
  fieldName: string,
  preset: EditorPresetName,
): Field {
  if ("fields" in field && Array.isArray(field.fields)) {
    return {
      ...field,
      fields: field.fields.map((child) => configureFieldEditor(
        child, fieldName, preset
      )),
    } as Field;
  }

  if (field.type === "tabs") {
    return {
      ...field,
      tabs: field.tabs.map((tab) => (
        "fields" in tab
          ? {
              ...tab,
              fields: tab.fields.map((child) => configureFieldEditor(
                child, fieldName, preset
              )),
            }
          : tab
      )),
    } as Field;
  }

  if (!("name" in field) || field.name !== fieldName || field.type !== "richText") {
    return field;
  }

  return {
    ...field,
    editor: createEditor({ preset, features: editorFeatures, }),
  } satisfies RichTextField;
}
