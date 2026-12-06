import type { PayloadRequest } from "payload";

import {
  legalPageDefaultTitles,
  legalPageFields,
  type LegalPageKey,
  legalPageKeys,
} from "@repo/schema/content/legal-pages";
import { z } from "zod";

import { writeCmsEvent } from "../../shared/lib/logging.service";

type ReportFallback = (field: string,) => void;

// A stored value that is missing or invalid never fails the read; the title falls back to the seeded one.
// A value that is stored but invalid is reported by field name; null and undefined are plain "never saved".
function legalPageSchema(key: LegalPageKey, report: ReportFallback,) {
  function fallback<Value,>(field: string, value: Value,) {
    return (context: { input: unknown },) => {
      if (context.input !== null && context.input !== undefined) report(`${key}.${field}`,);

      return value;
    };
  }

  return z.preprocess(
    (value,) => {
      if (typeof value === "object" && value !== null && !Array.isArray(value,)) return value;
      if (value !== null && value !== undefined) report(key,);

      return {};
    },
    z.object({
      // A group that was never saved has no content key; zod 4 rejects a missing key on a bare unknown.
      content: z.unknown().default(null,),
      seoDescription: legalPageFields.seoDescription.schema.catch(fallback("seoDescription", null,),),
      seoTitle: legalPageFields.seoTitle.schema.catch(fallback("seoTitle", null,),),
      title: legalPageFields.title.schema.catch(fallback("title", legalPageDefaultTitles[key],),),
      updatedOn: legalPageFields.updatedOn.schema.nullable().catch(fallback("updatedOn", null,),),
    },),
  );
}

function legalPagesSchema(report: ReportFallback,) {
  return z.object(
    Object.fromEntries(
      legalPageKeys.map((key,) => [key, legalPageSchema(key, report,),] as const,),
    ) as Record<LegalPageKey, ReturnType<typeof legalPageSchema>>,
  );
}

export type LegalPages = z.infer<ReturnType<typeof legalPagesSchema>>;

export type LegalPage = LegalPages[LegalPageKey];

// Parses the stored global. `fallbacks` lists every stored-but-invalid field that read as its fallback.
export function parseLegalPages(raw: unknown,): { fallbacks: string[], pages: LegalPages } {
  const fallbacks: string[] = [];
  const pages = legalPagesSchema((field,) => fallbacks.push(field,),).parse(raw,);

  return { fallbacks, pages, };
}

// Reads the legal-pages global with the caller's access; every page is present, even when never saved.
// `log` is the CMS logging wrapper; tests pass a recorder.
export async function readLegalPages(req: PayloadRequest, log: typeof writeCmsEvent = writeCmsEvent,): Promise<LegalPages> {
  const raw = await req.payload.findGlobal({
    slug: "legal-pages",
    depth: 0,
    overrideAccess: false,
    req,
  },);
  const { fallbacks, pages, } = parseLegalPages(raw,);

  // Field names only: the stored values never reach the log.
  if (fallbacks.length > 0) {
    log(
      "warn",
      {
        event: "content.legal-pages.fallback-used",
        failed: fallbacks.length,
        scope: fallbacks.join(",",),
      },
      "Legal pages read with fallback values",
    );
  }

  return pages;
}
