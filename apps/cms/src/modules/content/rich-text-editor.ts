import { createEditor } from "@nexload-sdk/payload-editor";

import type { EditorPresetName } from "@nexload-sdk/payload-editor";
import type { Field, RichTextField } from "payload";

export function configureRichTextEditor (
  fields: Field[],
  fieldName: string,
  preset: EditorPresetName
): Field[] {
  return fields.map((field) => {
    if (!("name" in field) || field.name !== fieldName || field.type !== "richText") {
      return field;
    }

    return {
      ...field,
      editor: createEditor({
        preset,
        features: {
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
        },
      }),
    } satisfies RichTextField;
  });
}
