import {
  type CustomOrderQuote,
  isShippingMethodOffered,
  resolveProvinceCode,
  shippingCost,
} from "@repo/contracts/custom-orders";
import { match } from "ts-pattern";

import { formatDecimal, formatNumber } from "@/shared/lib";

import type { ReviewAccount } from "./_review-account.hook.client";

import { withAutoLastCell } from "./_split.util";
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
  /** The stored draft has been read (found or not); nothing is saved before, so an empty start cannot overwrite it. */
  hydrated: boolean;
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
  | { type: "restore"; stored: { draft: WizardDraft; filesDropped: boolean } | null }
  | { type: "reveal-invalid" };

export function initialWizardState(draft: WizardDraft): WizardState {
  return { draft, errors: {}, files: {}, filesDropped: false, hydrated: false, rejections: {}, serverQuote: null, stage: "base" };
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
      const next = { ...state, draft: withAutoLastCell(draft), serverQuote: null };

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
    .with({ type: "restore" }, ({ stored }) => {
      if (stored === null) return { ...state, hydrated: true };
      const draft = withAutoLastCell(stored.draft);

      return {
        ...state,
        draft,
        errors: {},
        filesDropped: stored.filesDropped,
        hydrated: true,
        stage: firstInvalidStage(draft, catalog, state.files) ?? "review",
      };
    })
    .with({ type: "reveal-invalid" }, () => {
      const stage = firstInvalidStage(state.draft, catalog, state.files);

      if (stage === null) return state;

      return { ...state, errors: stageErrors(stage, state.draft, catalog, state.files), stage };
    })
    .exhaustive();
}

type QuantityTier = { discountBasisPoints: number; minimumQuantity: number };

const QUANTITY_CHOICE_LIMIT = 4;

/**
 * The quantity chips of step 1: the model's minimum, then each quantity tier above it, so the tier
 * discounts read as choices. At most four.
 */
export function quantityChoices(
  minimum: number,
  tiers: ReadonlyArray<QuantityTier>,
): Array<{ discountBasisPoints: number | null; quantity: number }> {
  const above = [...tiers]
    .filter((tier) => tier.minimumQuantity > minimum)
    .sort((a, b) => a.minimumQuantity - b.minimumQuantity)
    .map((tier) => ({ discountBasisPoints: tier.discountBasisPoints, quantity: tier.minimumQuantity }));

  return [{ discountBasisPoints: null, quantity: minimum }, ...above].slice(0, QUANTITY_CHOICE_LIMIT);
}

const LIGHT_LUMINANCE = 0.6;

function channel(hex: string): number {
  const value = Number.parseInt(hex, 16) / 255;

  return value <= 0.039_28 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Whether a catalog swatch is light enough to fade into white: relative luminance above 0.6. */
export function isLightColor(hex: string): boolean {
  const match6 = /^#?([\da-f]{6}|[\da-f]{3})$/i.exec(hex.trim());

  if (!match6?.[1]) return false;

  const digits = match6[1].length === 3 ? [...match6[1]].map((digit) => digit + digit).join("") : match6[1];
  const luminance = 0.2126 * channel(digits.slice(0, 2))
    + 0.7152 * channel(digits.slice(2, 4))
    + 0.0722 * channel(digits.slice(4, 6));

  return luminance > LIGHT_LUMINANCE;
}

/** The sum of one colour's sizes. */
export function colorTotal(sizes: Record<number, number>): number {
  return Object.values(sizes).reduce((sum, quantity) => sum + quantity, 0);
}

/** A nudge toward a full fabric reaches only a colour this close to one: a tenth of its quantity. */
const BOLT_NUDGE_SHARE = 0.1;

/**
 * The hats a colour misses to its next full fabric («پارچهٔ کامل»), when it is close enough to be
 * worth saying: at most a tenth of its quantity (at least 1). Otherwise, or when it is full, null.
 */
export function boltNudge(quantity: number, capacity: number): number | null {
  if (capacity <= 0 || quantity <= 0 || quantity % capacity === 0) return null;

  const missing = capacity - (quantity % capacity);

  return missing <= Math.max(1, Math.floor(quantity * BOLT_NUDGE_SHARE)) ? missing : null;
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
 * offered, else the default address and the first method that serves it. The rules and the cost are
 * the ones the CMS stores the order with, so the price here is the price of the order.
 */
export function reviewChoice<Address extends { id: number | string; isDefault?: boolean | null; province: string }>(
  addresses: readonly Address[],
  methods: readonly ShippingMethod[],
  order: { goodsTotal: number; totalQuantity: number },
  picked: { addressId: string; shippingMethodId: string },
): { address: Address | null; method: ShippingMethod | null; shippingMethods: ShippingMethod[] } {
  const address = addresses.find((item) => String(item.id) === picked.addressId)
    ?? addresses.find((item) => item.isDefault)
    ?? addresses[0]
    ?? null;
  const context = {
    discountedSubtotal: order.goodsTotal,
    // The catalog has already put the threshold of the shop into every method without its own.
    globalFreeThreshold: null,
    itemCount: order.totalQuantity,
    provinceCode: address && resolveProvinceCode(address.province),
  };
  const shippingMethods = address
    ? methods
      .filter((method) => isShippingMethodOffered(method, context))
      .map((method) => ({ ...method, price: shippingCost(method, context) }))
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
