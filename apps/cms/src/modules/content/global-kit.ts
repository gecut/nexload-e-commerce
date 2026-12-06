import type { Field, GlobalConfig, GlobalSlug, Payload } from "payload";

import { publicRead, staffOnly } from "../../shared/lib/principal.access";
import { globalTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

type ManagedGlobalInput = {
  access?: GlobalConfig["access"];
  fields: Field[];
  group: string;
  label: string;
  slug: GlobalSlug;
};

// An admin-managed page global: public read, staff update, and global-tag revalidation.
export function managedGlobal(input: ManagedGlobalInput,): GlobalConfig {
  return {
    slug: input.slug,
    label: input.label,
    access: { read: publicRead, update: staffOnly, ...input.access, },
    admin: { group: input.group, },
    fields: input.fields,
    hooks: revalidator.globalHooks(input.slug, {
      tags: () => globalTags(input.slug,),
    },),
  };
}

function isRecord(value: unknown,): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasText(nodes: unknown[],): boolean {
  return nodes.some((node,) => {
    if (!isRecord(node,)) {
      return false;
    }
    if (typeof node.text === "string" && node.text.trim() !== "") {
      return true;
    }

    return Array.isArray(node.children,) && hasText(node.children,);
  },);
}

// True when a Lexical value holds no visible text. Non-text leaves (uploads, rules) do not count.
export function isEmptyRichText(value: unknown,): boolean {
  if (!isRecord(value,) || !isRecord(value.root,) || !Array.isArray(value.root.children,)) {
    return true;
  }

  return !hasText(value.root.children,);
}

type GlobalUpdateData = Parameters<Payload["updateGlobal"]>[0]["data"];

// Writes the global only when it was never saved, so a seed run never overwrites staff edits.
export async function seedGlobalOnce(
  payload: Payload,
  slug: GlobalSlug,
  data: GlobalUpdateData,
  context?: Record<string, unknown>,
): Promise<boolean> {
  const current = await payload.findGlobal({ slug, depth: 0, },);

  if (current.createdAt) {
    return false;
  }
  await payload.updateGlobal({ slug, context, data, },);

  return true;
}
