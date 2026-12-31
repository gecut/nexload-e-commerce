import * as z from "zod";

import { toPersianDigits } from "@nexload-sdk/persian/digits";

import {
  homeBannerRule,
  type HomeSectionKey,
  homeSectionKeys,
  homeSections,
  type HomeSectionVariant
} from "./home-sections.constants";

export type HomeSection = { key: HomeSectionKey; variant: HomeSectionVariant; visible: boolean };

const keySchema = z.object({ key: z.enum(homeSectionKeys), });

function variantsOf(key: HomeSectionKey): readonly HomeSectionVariant[] {
  return homeSections[key].variants;
}

function defaultSection(key: HomeSectionKey): HomeSection {
  return { key, variant: homeSections[key].variants[0], visible: homeSections[key].defaultVisible, };
}

/** The page of a shop that never changed it. */
export const defaultHomeSections: readonly HomeSection[] = homeSectionKeys.map(defaultSection);

/** The key of a stored row, or null for a row of no known section. */
function rowKey(row: unknown): HomeSectionKey | null {
  return keySchema.safeParse(row).data?.key ?? null;
}

/** A row of this section with its good values; a value that the section does not know becomes its default. */
function readRow(key: HomeSectionKey, row: unknown): { isWhole: boolean; section: HomeSection } {
  const { variant, visible, } = row as { variant?: unknown; visible?: unknown };
  const fallback = defaultSection(key);
  const known = variantsOf(key).find((candidate) => candidate === variant);

  return {
    isWhole: known !== undefined && typeof visible === "boolean",
    section: {
      key,
      variant: known ?? fallback.variant,
      visible: typeof visible === "boolean" ? visible : fallback.visible,
    },
  };
}

const labels = (keys: readonly HomeSectionKey[]) => keys.map((key) => `«${homeSections[key].label}»`).join("، ");

/** The first Persian sentence for a rule that the list breaks, or null when every section is there exactly once. */
export function homeSectionsProblem(value: unknown): string | null {
  if (!Array.isArray(value)) return "فهرست بخش‌های صفحه اصلی درست نیست. صفحه را دوباره باز کنید.";
  const seen = new Set<HomeSectionKey>();

  for (const row of value as unknown[]) {
    const key = rowKey(row);

    if (key === null) return "یکی از بخش‌ها در صفحه اصلی وجود ندارد. صفحه را دوباره باز کنید.";
    if (seen.has(key)) return `بخش ${labels([key])} دو بار آمده است. هر بخش فقط یک بار در صفحه اصلی می‌آید.`;
    if (!readRow(key, row).isWhole) return `شکل یا نمایش بخش ${labels([key])} درست نیست. دوباره انتخاب کنید.`;
    seen.add(key);
  }
  const missing = homeSectionKeys.filter((key) => !seen.has(key));

  return missing.length === 0
    ? null
    : `این بخش‌ها در فهرست نیستند: ${labels(missing)}. به‌جای برداشتن یک بخش، آن را پنهان کنید.`;
}

/**
 * The list the storefront can always draw. Good rows keep their place and their values, an unknown or repeated row goes
 * away, and a missing section comes at the end as its default. A page that was never saved is not a repair.
 */
export function repairHomeSections(value: unknown): { repaired: boolean; sections: HomeSection[] } {
  const isNeverSaved = value === undefined || value === null;
  const rows: unknown[] = Array.isArray(value) ? value : [];
  const sections = new Map<HomeSectionKey, HomeSection>();

  for (const row of rows) {
    const key = rowKey(row);

    if (key !== null && !sections.has(key)) sections.set(key, readRow(key, row).section);
  }
  for (const section of defaultHomeSections) {
    if (!sections.has(section.key)) sections.set(section.key, { ...section, });
  }

  return { repaired: !isNeverSaved && homeSectionsProblem(value) !== null, sections: [...sections.values()], };
}

/** The Persian refusal of a banner photo, or null when the storefront can show it whole and sharp. */
export function homeBannerProblem({ height, width, }: { height: number; width: number }): string | null {
  const { minimumHeight, minimumWidth, ratio, recommendedHeight, recommendedWidth, tolerance, } = homeBannerRule;
  const isLargeEnough = width >= minimumWidth && height >= minimumHeight;
  const isRightShape = Math.abs(width / height / ratio - 1) <= tolerance;

  if (isLargeEnough && isRightShape) return null;

  return toPersianDigits(
    `اندازه این تصویر ${width} در ${height} است و برای بنر مناسب نیست. `
    + `تصویری با اندازه ${recommendedWidth} در ${recommendedHeight} انتخاب کنید.`
  );
}
