import type { CustomOrderQuote } from "@repo/contracts/custom-orders";

import { match } from "ts-pattern";

import { formatDecimal, formatNumber } from "@/shared/lib";

import type { ReviewAccount } from "./_review-account.hook.client";

import {
  type ArtworkPick,
  type CustomOrderCatalog,
  firstInvalidStage,
  stageErrors,
  type WizardDraft,
  type WizardStage,
  wizardStages,
} from "./_wizard-state.util";

/** Everything the wizard keeps in memory between steps; the files never leave it. */
export type WizardState = {
  draft: WizardDraft;
  /** Field key → Persian message, shown after a press on «ادامه» and kept current while the visitor edits. */
  errors: Record<string, string>;
  files: Record<string, ArtworkPick>;
  /** A restored draft had placements whose files a reload cannot keep. */
  filesDropped: boolean;
  /** Placement code → why the last file chosen for it was refused; the refused file is not kept. */
  rejections: Record<string, string>;
  /** The CMS quote of a refused create: prices changed after the catalog loaded. */
  serverQuote: CustomOrderQuote | null;
  stage: WizardStage;
};

export type WizardAction =
  | { type: "continue" }
  | { type: "edit"; draft: WizardDraft }
  | { type: "go-to"; stage: WizardStage }
  | { type: "pick-file"; code: string; pick: ArtworkPick }
  | { type: "price-changed"; quote: CustomOrderQuote }
  | { type: "reject-file"; code: string; message: string }
  | { type: "remove-file"; code: string }
  | { type: "restore"; draft: WizardDraft; filesDropped: boolean }
  | { type: "reveal-invalid" };

export function initialWizardState(draft: WizardDraft): WizardState {
  return { draft, errors: {}, files: {}, filesDropped: false, rejections: {}, serverQuote: null, stage: "base" };
}

export function previousStage(stage: WizardStage): WizardStage {
  return wizardStages[Math.max(0, wizardStages.indexOf(stage) - 1)] ?? stage;
}

function nextStage(stage: WizardStage): WizardStage {
  const index = wizardStages.indexOf(stage);

  return wizardStages[Math.min(index + 1, wizardStages.length - 1)] ?? stage;
}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([entry]) => entry !== key));
}

/** Errors stay hidden until the first press on «ادامه»; after it they follow every edit. */
function refreshErrors(catalog: CustomOrderCatalog, state: WizardState): Record<string, string> {
  if (Object.keys(state.errors).length === 0) return {};

  return stageErrors(state.stage, state.draft, catalog, state.files);
}

/**
 * The wizard's transitions as a pure function, so a press can be checked without a DOM. A step with
 * errors keeps its stage and shows them; the button that asked is never disabled for it.
 */
export function reduceWizard(catalog: CustomOrderCatalog, state: WizardState, action: WizardAction): WizardState {
  return match(action)
    .with({ type: "continue" }, () => {
      const errors = stageErrors(state.stage, state.draft, catalog, state.files);

      if (Object.keys(errors).length > 0) return { ...state, errors };

      return { ...state, errors: {}, stage: nextStage(state.stage) };
    })
    .with({ type: "edit" }, ({ draft }) => {
      // A new draft is a new price question: the refused quote no longer answers it.
      const next = { ...state, draft, serverQuote: null };

      return { ...next, errors: refreshErrors(catalog, next) };
    })
    .with({ type: "go-to" }, ({ stage }) => ({ ...state, errors: {}, stage }))
    .with({ type: "pick-file" }, ({ code, pick }) => {
      const next = { ...state, files: { ...state.files, [code]: pick }, rejections: withoutKey(state.rejections, code) };

      return { ...next, errors: refreshErrors(catalog, next) };
    })
    .with({ type: "price-changed" }, ({ quote }) => ({ ...state, serverQuote: quote }))
    .with({ type: "reject-file" }, ({ code, message }) => ({
      ...state,
      rejections: { ...state.rejections, [code]: message },
    }))
    .with({ type: "remove-file" }, ({ code }) => {
      const next = { ...state, files: withoutKey(state.files, code), rejections: withoutKey(state.rejections, code) };

      return { ...next, errors: refreshErrors(catalog, next) };
    })
    .with({ type: "restore" }, ({ draft, filesDropped }) => ({
      ...state,
      draft,
      errors: {},
      filesDropped,
      stage: firstInvalidStage(draft, catalog, state.files) ?? "review",
    }))
    .with({ type: "reveal-invalid" }, () => {
      const stage = firstInvalidStage(state.draft, catalog, state.files);

      if (stage === null) return state;

      return { ...state, errors: stageErrors(stage, state.draft, catalog, state.files), stage };
    })
    .exhaustive();
}

/** The sum of one colour's sizes. */
export function colorTotal(sizes: Record<number, number>): number {
  return Object.values(sizes).reduce((sum, quantity) => sum + quantity, 0);
}

/**
 * «افزودن {r} عدد» under a colour: the extra hats go to that colour's first size, and the total
 * grows by the same amount so the matrix stays balanced.
 */
export function addToColor(draft: WizardDraft, code: string, amount: number, firstSizeId: number): WizardDraft {
  return {
    ...draft,
    colors: draft.colors.map((color) => color.code === code
      ? { ...color, sizes: { ...color.sizes, [firstSizeId]: (color.sizes[firstSizeId] ?? 0) + amount } }
      : color),
    totalQuantity: draft.totalQuantity + amount,
  };
}

const BYTES_PER_MB = 1024 * 1024;

/** The artwork rules of the custom-order settings. */
export type ArtworkSettings = { allowedFileExtensions: readonly string[]; maxFileSizeMb: number };

/** The extension as the settings name it: `jpg` is stored as `jpeg`. */
function fileExtension(name: string): string {
  const extension = name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";

  return extension === "jpg" ? "jpeg" : extension;
}

/** Why a picked artwork file cannot be kept, or `null` when it can. */
export function checkArtworkFile(
  file: Pick<File, "name" | "size">,
  settings: ArtworkSettings,
): string | null {
  if (!settings.allowedFileExtensions.includes(fileExtension(file.name))) return "فرمت فایل مجاز نیست";
  if (file.size > settings.maxFileSizeMb * BYTES_PER_MB) {
    return `حجم فایل بیشتر از ${formatNumber(settings.maxFileSizeMb)} مگابایت است`;
  }

  return null;
}

/** Whether the picked file can be shown as a thumbnail through an object URL. */
export function isPreviewableImage(name: string): boolean {
  const extension = fileExtension(name);

  return extension === "png" || extension === "jpeg";
}

/** The `accept` list of the file picker: each allowed extension, with `.jpg` beside `.jpeg`. */
export function acceptedArtworkTypes(extensions: readonly string[]): string[] {
  return extensions.flatMap((extension) => extension === "jpeg" ? [".jpeg", ".jpg"] : [`.${extension}`]);
}

/** A whole percentage from basis points, with up to two decimals when the rate has them. */
export function formatPercent(basisPoints: number): string {
  if (basisPoints % 100 === 0) return formatNumber(basisPoints / 100);

  return formatDecimal(basisPoints / 100, basisPoints % 10 === 0 ? 1 : 2);
}

type ShippingMethod = CustomOrderCatalog["shippingMethods"][number];

/**
 * The address and shipping method the review step uses: the visitor's pick while it is still
 * offered, else the default address and the first method that serves its province.
 */
export function reviewChoice<Address extends { id: number | string; isDefault?: boolean | null; province: string }>(
  addresses: readonly Address[],
  methods: readonly ShippingMethod[],
  picked: { addressId: string; shippingMethodId: string },
): { address: Address | null; method: ShippingMethod | null; shippingMethods: ShippingMethod[] } {
  const address = addresses.find((item) => String(item.id) === picked.addressId)
    ?? addresses.find((item) => item.isDefault)
    ?? addresses[0]
    ?? null;
  const shippingMethods = address
    ? methods.filter((method) => method.provinces.length === 0 || method.provinces.includes(address.province))
    : [];
  const method = shippingMethods.find((item) => String(item.id) === picked.shippingMethodId) ?? shippingMethods[0] ?? null;

  return { address, method, shippingMethods };
}

/**
 * Why the deposit cannot be paid yet from the account part of the review step, or `null` when an
 * address and a shipping method are chosen.
 */
export function payBlocker(
  account: ReviewAccount,
  choice: { address: unknown; method: unknown },
): string | null {
  return match(account)
    .with({ status: "signed-out" }, () => "برای پرداخت بیعانه، ابتدا وارد حساب خود شوید.")
    .with({ status: "checking" }, { status: "loading" }, () => "اطلاعات حساب در حال بارگذاری است؛ چند لحظه بعد دوباره تلاش کنید.")
    .with({ status: "failed" }, () => "نشانی‌های شما بارگذاری نشد؛ «تلاش دوباره» را بزنید.")
    .with({ status: "ready" }, ({ addresses }) => {
      if (addresses.length === 0) return "ابتدا یک نشانی تحویل به حساب خود اضافه کنید.";

      return choice.address && choice.method ? null : "نشانی و روش ارسال را انتخاب کنید.";
    })
    .exhaustive();
}
