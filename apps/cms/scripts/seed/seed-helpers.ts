import type {
  CollectionSlug,
  DataFromCollectionSlug,
  Payload,
  PayloadRequest,
  RequiredDataFromCollectionSlug,
  Where,
} from "payload";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";

import type { Media, Staff } from "@/generated/payload-types";

import { formatSlug } from "@nexload-sdk/payload-fields";

import { isSeedAssetUpload } from "./source-data";
import { holdsData } from "./stored-data";

export type SeedAction = "created" | "updated";

export type SeedSummary = Record<string, { created: number; updated: number }>;

export type SeedRuntime = {
  /** Null while the shop has no staff: the first admin of a real shop is made in the panel, after the first seed. */
  admin: Staff | null
  /** The time of the run; every date of the seed counts from it. */
  now: Date
  payload: Payload
  summary: SeedSummary
};

/**
 * Context for seed writes. It keeps the revalidator silent, and it tells the hook of the product photos that the seed
 * names the main photo itself: that hook reads and writes as the current user, and a new shop has no staff yet.
 */
export const SEED_CONTEXT = { "product-media-primary-sync": true, seed: true, skipRevalidate: true, } as const;

/** Runs `work` on one request in one transaction, so a run that stops half way leaves no half-made record. */
export async function inSeedTransaction<Result>(
  { admin, payload }: Pick<SeedRuntime, "admin" | "payload">,
  work: (req: PayloadRequest) => Promise<Result>,
): Promise<Result> {
  const req = await createLocalReq({ context: { ...SEED_CONTEXT, }, ...(admin ? { user: admin, } : {}), }, payload);

  await initTransaction(req);
  try {
    const result = await work(req);

    await commitTransaction(req);

    return result;
  } catch (error) {
    await killTransaction(req);
    throw error;
  }
}

type SeedUpdate = <TSlug extends CollectionSlug>(options: {
  collection: TSlug
  context: typeof SEED_CONTEXT
  data: RequiredDataFromCollectionSlug<TSlug>
  id: DataFromCollectionSlug<TSlug>["id"]
  overrideAccess: true
  req?: PayloadRequest
  user: Staff | null
}) => Promise<DataFromCollectionSlug<TSlug>>;

export function seedSlug(value: string): string {
  return formatSlug(value);
}

export function recordSeedAction(
  summary: SeedSummary,
  collection: string,
  action: SeedAction,
): void {
  const current = summary[collection] ?? { created: 0, updated: 0, };
  current[action] += 1;
  summary[collection] = current;
}

/**
 * Creates the document, or updates the one `where` finds; a document that already holds the data is left alone.
 * `createOnly` holds the fields that only a create writes, so a reseed keeps what they count or what staff chose.
 * `req` joins the write to an open transaction.
 */
export async function upsert<TSlug extends CollectionSlug, TCreateOnly extends keyof RequiredDataFromCollectionSlug<TSlug> = never>(
  runtime: SeedRuntime,
  collection: TSlug,
  where: Where,
  data: Omit<RequiredDataFromCollectionSlug<TSlug>, TCreateOnly>,
  createOnly?: Pick<RequiredDataFromCollectionSlug<TSlug>, TCreateOnly>,
  req?: PayloadRequest,
): Promise<DataFromCollectionSlug<TSlug>> {
  const existing = await runtime.payload.find({
    collection,
    depth: 0,
    limit: 1,
    overrideAccess: true,
    ...(req ? { req, } : {}),
    where,
  });
  const document = existing.docs[0];

  if (document) {
    if (holdsData(document, data)) return document;
    // Payload's generic update overload cannot infer a single-document result
    // while the collection slug itself is generic, so narrow it for this helper.
    const updateDocument = runtime.payload.update.bind(runtime.payload) as unknown as SeedUpdate;
    const updated = await updateDocument({
      collection,
      context: SEED_CONTEXT,
      // A create-only field is absent from the update, which Payload treats as untouched.
      data: data as RequiredDataFromCollectionSlug<TSlug>,
      id: document.id,
      overrideAccess: true,
      ...(req ? { req, } : {}),
      user: runtime.admin,
    });
    recordSeedAction(runtime.summary, collection, "updated");

    return updated;
  }

  const created = await runtime.payload.create({
    collection,
    context: SEED_CONTEXT,
    data: { ...data, ...createOnly, } as RequiredDataFromCollectionSlug<TSlug>,
    overrideAccess: true,
    ...(req ? { req, } : {}),
    user: runtime.admin,
  });
  recordSeedAction(runtime.summary, collection, "created");

  return created;
}

export async function upsertMedia(
  runtime: SeedRuntime,
  input: {
    alt: string
    caption?: string
    filePath: string
    filename: string
  },
): Promise<Media> {
  const stem = input.filename.replace(/\.[^.]+$/u, "");
  // `like` narrows the rows; the exact rule is `isSeedAssetUpload`, since Payload may rename the file.
  const existing = await runtime.payload.find({
    collection: "media",
    depth: 0,
    limit: 20,
    overrideAccess: true,
    sort: "id",
    where: { filename: { like: stem, }, },
  });
  const document = existing.docs.find((doc) =>
    typeof doc.filename === "string" && isSeedAssetUpload(doc.filename, input.filename));

  if (document) {
    if (holdsData(document, { alt: input.alt, caption: input.caption, })) return document;
    const updated = await runtime.payload.update({
      collection: "media",
      context: SEED_CONTEXT,
      data: { alt: input.alt, caption: input.caption ?? null, },
      id: document.id,
      overrideAccess: true,
      user: runtime.admin,
    });
    recordSeedAction(runtime.summary, "media", "updated");

    return updated;
  }

  const data = await readFile(input.filePath);
  const created = await runtime.payload.create({
    collection: "media",
    context: SEED_CONTEXT,
    data: { alt: input.alt, caption: input.caption ?? null, },
    file: {
      data,
      mimetype: mimeType(input.filePath),
      name: input.filename,
      size: data.byteLength,
    },
    overrideAccess: true,
    user: runtime.admin,
  });
  recordSeedAction(runtime.summary, "media", "created");

  return created;
}

function mimeType(filePath: string): string {
  const extension = path.extname(filePath).toLowerCase();

  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  if (extension === ".svg") return "image/svg+xml";
  throw new Error(`Unsupported seed asset type: ${extension}`);
}

/** The moment that lies `days` before the run; a negative number lies after it. */
export function daysBefore(now: Date, days: number): Date {
  return new Date(now.getTime() - Math.round(days * 86_400_000));
}

export function requiredMapValue<Key, Value>(map: Map<Key, Value>, key: Key): Value {
  const value = map.get(key);

  if (value === undefined) throw new Error(`Seed dependency was not found: ${String(key)}`);

  return value;
}

export function requiredSeedValue<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Seed data is missing ${label}.`);

  return value;
}

export function basisPointsForUnitPrice(
  basePrice: number,
  unitPrice: number,
): number {
  if (basePrice <= 0 || unitPrice >= basePrice) return 1;

  return Math.max(
    1,
    Math.min(10_000, Math.round(((basePrice - unitPrice) / basePrice) * 10_000)),
  );
}
