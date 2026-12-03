import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";

import { RichText } from "@payloadcms/richtext-lexical/react";

function isSerializedEditorState(value: unknown): value is SerializedEditorState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const root = (value as { root?: unknown }).root;

  return Boolean(root && typeof root === "object" && !Array.isArray(root));
}

export function CmsRichText({ data }: { data: unknown }) {
  return isSerializedEditorState(data) ? <RichText data={data} /> : null;
}
