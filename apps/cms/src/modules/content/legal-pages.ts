import type { PayloadRequest } from "payload";

import {
  legalPageDefaultTitles,
  legalPageFields,
  type LegalPageKey,
  legalPageKeys,
} from "@repo/schema/content/legal-pages";
import { z } from "zod";

// A stored value that is missing or invalid never fails the read; the title falls back to the seeded one.
function legalPageSchema(key: LegalPageKey,) {
  return z.preprocess(
    (value,) => (typeof value === "object" && value !== null && !Array.isArray(value,) ? value : {}),
    z.object({
      content: z.unknown(),
      seoDescription: legalPageFields.seoDescription.schema.catch(null,),
      seoTitle: legalPageFields.seoTitle.schema.catch(null,),
      title: legalPageFields.title.schema.catch(legalPageDefaultTitles[key],),
      updatedOn: legalPageFields.updatedOn.schema.nullable().catch(null,),
    },),
  );
}

const legalPagesSchema = z.object(
  Object.fromEntries(
    legalPageKeys.map((key,) => [key, legalPageSchema(key,),] as const,),
  ) as Record<LegalPageKey, ReturnType<typeof legalPageSchema>>,
);

export type LegalPages = z.infer<typeof legalPagesSchema>;

export type LegalPage = LegalPages[LegalPageKey];

// Reads the legal-pages global with the caller's access; every page is present, even when never saved.
export async function readLegalPages(req: PayloadRequest,): Promise<LegalPages> {
  const raw = await req.payload.findGlobal({
    slug: "legal-pages",
    depth: 0,
    overrideAccess: false,
    req,
  },);

  return legalPagesSchema.parse(raw,);
}
