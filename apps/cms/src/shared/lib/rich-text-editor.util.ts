import type { Field } from "payload";

import type {
  EditorFeatureConfig,
  EditorPresetName,
} from "@nexload-sdk/payload-editor";

import { createEditor } from "@nexload-sdk/payload-editor";

import { mapFields } from "./_map-fields.util";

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
  return mapFields(fields, (field) => {
    if (field.type !== "richText" || field.name !== fieldName) {
      return field;
    }

    return {
      ...field,
      editor: createEditor({ preset, features: editorFeatures, }),
    };
  });
}
