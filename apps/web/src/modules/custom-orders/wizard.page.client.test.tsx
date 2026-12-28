import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { ReviewAccount, ReviewAddress } from "./_review-account.hook.client";

import { estimateFor, type PricedQuote } from "./_estimate.util";
import { CustomOrderEstimator } from "./_estimator.comp.client";
import { CustomOrderStepBase } from "./_step-base.comp.client";
import { CustomOrderStepPlacements } from "./_step-placements.comp.client";
import { CustomOrderStepReview, type CustomOrderStepReviewProps } from "./_step-review.comp.client";
import { submitCustomOrder, type SubmitDeps } from "./_submit.hook.client";
import { initialWizardState, payBlocker, reduceWizard, reviewChoice, type WizardState } from "./_wizard-flow.util";
import { focusFirstInvalidBlock } from "./_wizard-focus.util";
import { type CustomOrderCatalog, emptyDraft, type WizardDraft } from "./_wizard-state.util";
import { CustomOrderWizard } from "./wizard.page.client";

const catalog: CustomOrderCatalog = {
  decorationMethods: [{ id: 10, title: "گلدوزی", unitPrice: 80_000 }],
  fabrics: [
    {
      boltLengthCm: 4_000,
      boltPrice: 8_000_000,
      colors: [{ available: true, code: "black", hex: "#111111", title: "مشکی" }],
      id: 2,
      title: "کتان ضخیم",
    },
  ],
  models: [
    {
      allowedFabricIds: [2],
      allowedSizeIds: [1],
      consumptionCm: 25,
      description: null,
      id: 1,
      image: { alt: "کلاه بیسبالی", height: 800, id: 1, url: "https://cdn.example.com/hat.jpg", width: 800 },
      laborPrice: 150_000,
      minimumOrderQuantity: 100,
      placements: [{ allowedMethodIds: [10], code: "front", title: "جلو" }],
      slug: "baseball-cap",
      title: "کلاه بیسبالی",
    },
  ],
  settings: {
    allowedFileExtensions: ["png", "jpeg", "pdf", "ai", "svg", "eps"],
    depositRateBasisPoints: 3_000,
    depositTimeoutHours: 24,
    fullBoltDiscountBasisPoints: 500,
    maxFileSizeMb: 20,
    quantityTiers: [
      { discountBasisPoints: 1_000, minimumQuantity: 100 },
      { discountBasisPoints: 1_500, minimumQuantity: 500 },
    ],
    tax: { enabled: true, pricesIncludeTax: false, rateBasisPoints: 1_000 },
  },
  shippingMethods: [
    {
      deliveryEstimate: "۲ تا ۴ روز کاری",
      description: null,
      freeAbove: null,
      id: 5,
      maximumOrderAmount: null,
      minimumItemCount: null,
      minimumOrderAmount: null,
      paymentMode: "prepaid",
      price: 120_000,
      provider: "post",
      provinces: [],
      title: "پست پیشتاز",
    },
  ],
  sizes: [{ id: 1, title: "S" }],
};

const completeDraft: WizardDraft = {
  ...emptyDraft,
  colors: [{ code: "black", sizes: { 1: 320 } }],
  decoration: "custom",
  fabricId: 2,
  modelId: 1,
  placements: [{ code: "front", methodId: 10 }],
  sizeIds: [1],
  totalQuantity: 320,
};

function reviewState(): WizardState {
  return {
    ...initialWizardState(completeDraft),
    files: { front: { file: new File(["artwork"], "logo.png", { type: "image/png" }), previewUrl: null } },
    stage: "review",
  };
}

const address = {
  city: "تهران",
  fullAddress: "خیابان آزادی، پلاک ۱",
  id: 11,
  isDefault: true,
  label: null,
  phone: "09123456789",
  postalCode: "1234567890",
  province: "تهران",
  receiverName: "سارا احمدی",
} as unknown as ReviewAddress;

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

function renderReview(state: WizardState, account: ReviewAccount, overrides: Partial<CustomOrderStepReviewProps> = {}) {
  const addresses = account.status === "ready" ? account.addresses : [];

  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <CustomOrderStepReview
        account={account}
        catalog={catalog}
        choice={reviewChoice(addresses, catalog.shippingMethods, { goodsTotal: 0, totalQuantity: 320 }, { addressId: "", shippingMethodId: "" })}
        draft={state.draft}
        files={state.files}
        legalLinks={[]}
        onAddressChange={() => {}}
        onEdit={() => {}}
        onPay={() => {}}
        onRetryAddresses={() => {}}
        onShippingChange={() => {}}
        onSignedIn={() => {}}
        pay={{ deposit: 25_280_640, message: null, pending: false }}
        priceChanged={state.serverQuote !== null}
        {...overrides}
      />
    </AppRouterContext.Provider>,
  );
}

test("pressing «ادامه» with errors keeps the stage, shows the messages and focuses the first invalid field", () => {
  const before = initialWizardState(emptyDraft);
  const after = reduceWizard(catalog, before, { type: "continue" });

  assert.equal(after.stage, "base");
  assert.equal(after.errors.modelId, "یک مدل انتخاب کنید");
  assert.equal(after.errors.fabricId, "یک پارچه انتخاب کنید");

  const step = renderToStaticMarkup(
    <CustomOrderStepBase catalog={catalog} draft={after.draft} errors={after.errors} estimate={estimateFor("base", after.draft, catalog, null)} onChange={() => {}} />,
  );

  assert.match(step, /یک مدل انتخاب کنید/);
  assert.match(step, /تعداد کل را وارد کنید/);
  // The model block is the first one marked invalid, so focus lands on its first radio.
  assert.ok(step.indexOf("data-invalid-field") < step.indexOf("type=\"radio\""));

  const focused: string[] = [];
  const field = (name: string, visible: boolean) => ({
    focus: () => focused.push(name),
    getClientRects: () => ({ length: visible ? 1 : 0 }),
  });
  const root = { querySelectorAll: () => [field("hidden table cell", false), field("model radio", true), field("quantity", true)] };

  assert.equal(focusFirstInvalidBlock(root as unknown as ParentNode), true);
  assert.deepEqual(focused, ["model radio"]);

  // The continue button stays enabled while the step is invalid.
  const page = renderToStaticMarkup(<CustomOrderWizard catalog={catalog} legalLinks={[]} />);
  const continueButton = /<button([^>]*)>(?:(?!<\/button>).)*?ادامه/su.exec(page);

  assert.ok(continueButton);
  assert.doesNotMatch(continueButton[1] ?? "", /\bdisabled\b/);
});

test("conflict keeps wizard state", async () => {
  const before = reviewState();
  const estimate = estimateFor("review", before.draft, catalog, null);

  assert.equal(estimate.kind, "quote");
  const local = (estimate as { quote: PricedQuote }).quote;
  const newQuote: PricedQuote = { ...local, depositAmount: 27_000_000, orderTotal: 90_000_000 };
  const calls: string[] = [];
  const deps = {
    create: (async () => {
      calls.push("create");
      throw new ORPCError("CONFLICT", { data: { quote: newQuote, reason: "price-changed" }, defined: true });
    }) as unknown as SubmitDeps["create"],
    createAttempt: (async () => {
      calls.push("createAttempt");
      throw new Error("not reached");
    }) as unknown as SubmitDeps["createAttempt"],
    randomUUID: () => "00000000-0000-4000-8000-000000000001",
  };

  const { outcome } = await submitCustomOrder(deps, null, {
    addressId: 11,
    draft: before.draft,
    files: before.files,
    quote: local,
    shippingMethodId: 5,
  });

  assert.deepEqual(calls, ["create"]);
  assert.deepEqual(outcome, { kind: "conflict", quote: newQuote });

  const after = reduceWizard(catalog, before, { quote: outcome.quote, type: "price-changed" });

  assert.equal(after.draft, before.draft);
  assert.equal(after.files, before.files);
  assert.equal(after.stage, "review");

  const estimator = renderToStaticMarkup(
    <CustomOrderEstimator
      depositRateBasisPoints={3_000}
      estimate={estimateFor(after.stage, after.draft, catalog, after.serverQuote)}
      stage={after.stage}
    />,
  );

  assert.match(estimator, /۹۰٬۰۰۰٬۰۰۰/);
  assert.match(estimator, /۲۷٬۰۰۰٬۰۰۰/);

  const review = renderReview(after, { addresses: [address], status: "ready" }, { pay: { deposit: 27_000_000, message: null, pending: false } });

  assert.match(review, /قیمت به‌روز شد؛ مبلغ جدید را بررسی کنید\./);
  assert.match(review, /پرداخت بیعانه — ۲۷٬۰۰۰٬۰۰۰ تومان/);
  assert.match(review, /logo\.png/);
});

test("signed out on review: the inline sign-in replaces address and shipping, and the files stay after signing in", () => {
  const state = reviewState();
  const signedOut = renderReview(state, { status: "signed-out" });

  assert.match(signedOut, /برای ثبت سفارش وارد شوید/);
  assert.match(signedOut, /placeholder="۰۹۱۲۳۴۵۶۷۸۹"/);
  assert.doesNotMatch(signedOut, /نشانی تحویل/);
  assert.doesNotMatch(signedOut, /روش ارسال/);
  assert.match(signedOut, /logo\.png/);

  // `onSignedIn` loads the addresses; the wizard state, files included, is untouched.
  const signedIn = renderReview(state, { addresses: [address], status: "ready" });

  assert.doesNotMatch(signedIn, /برای ثبت سفارش وارد شوید/);
  assert.match(signedIn, /نشانی تحویل/);
  assert.match(signedIn, /سارا احمدی/);
  assert.match(signedIn, /پست پیشتاز/);
  assert.match(signedIn, /logo\.png/);
});

test("model and fabric radios are named by their titles", () => {
  const draft = { ...emptyDraft, modelId: 1 };
  const html = renderToStaticMarkup(
    <CustomOrderStepBase catalog={catalog} draft={draft} errors={{}} estimate={estimateFor("base", draft, catalog, null)} onChange={() => {}} />,
  );

  assert.match(html, /<input[^>]*aria-label="کلاه بیسبالی"[^>]*type="radio"|<input[^>]*type="radio"[^>]*aria-label="کلاه بیسبالی"/);
  assert.match(html, /<input[^>]*aria-label="کتان ضخیم"[^>]*type="radio"|<input[^>]*type="radio"[^>]*aria-label="کتان ضخیم"/);
});

test("a block whose controls are hidden takes focus itself", () => {
  const focused: string[] = [];
  const hidden = { focus: () => focused.push("hidden radio"), getClientRects: () => ({ length: 0 }) };
  const block = { focus: () => focused.push("fabric block"), getClientRects: () => ({ length: 1 }), tabIndex: 0 };
  const root = {
    querySelectorAll: (selector: string) => selector === "[data-invalid-field]" ? [block] : [hidden],
  };

  assert.equal(focusFirstInvalidBlock(root as unknown as ParentNode), true);
  assert.deepEqual(focused, ["fabric block"]);
  assert.equal(block.tabIndex, -1);
});

test("a placement is a pressable option named by its title", () => {
  const draft = { ...completeDraft, placements: [] };
  const html = renderToStaticMarkup(
    <CustomOrderStepPlacements
      catalog={catalog}
      draft={draft}
      errors={{}}
      files={{}}
      filesDropped={false}
      onChange={() => {}}
      onRemoveFile={() => {}}
      onSelectFile={() => {}}
      rejections={{}}
    />,
  );

  assert.match(html, /<button[^>]*aria-pressed="false"[^>]*>جلو<\/button>/);
});

test("pay while signed out explains why and points at the inline sign-in", () => {
  const notice = payBlocker({ status: "signed-out" }, { address: null, method: null });

  assert.equal(notice, "برای پرداخت بیعانه، ابتدا وارد حساب خود شوید.");

  const html = renderReview(reviewState(), { status: "signed-out" }, { pay: { deposit: 25_280_640, message: notice, pending: false } });

  assert.match(html, /id="custom-order-account"/);
  assert.ok(html.indexOf("برای ثبت سفارش وارد شوید") < html.indexOf("برای پرداخت بیعانه، ابتدا وارد حساب خود شوید."));
  assert.equal(payBlocker({ addresses: [address], status: "ready" }, { address, method: catalog.shippingMethods[0] }), null);
});

test("on a phone the step body is the only scroll area", () => {
  const page = renderToStaticMarkup(<CustomOrderWizard catalog={catalog} legalLinks={[]} />);
  const scroll = /<div[^>]*data-wizard-scroll=""[^>]*>/u.exec(page);

  assert.ok(scroll);
  for (const name of ["overflow-y-auto", "overscroll-contain", "min-h-0", "flex-1", "lg:overflow-visible"]) {
    assert.ok(scroll[0].split(/[\s"]+/u).includes(name), name);
  }
});

test("the step's own button row shows only from lg", () => {
  const page = renderToStaticMarkup(<CustomOrderWizard catalog={catalog} legalLinks={[]} />);
  const section = /<section[\s\S]*?<\/section>/u.exec(page)?.[0] ?? "";
  const row = /<div class="([^"]*)"[^>]*>(?:(?!<div)[\s\S])*?ادامه/u.exec(section);

  assert.ok(row);
  assert.ok(row[1]?.split(" ").includes("hidden"));
  assert.ok(row[1]?.split(" ").includes("lg:flex"));
});

test("the first step has no back arrow", () => {
  const page = renderToStaticMarkup(<CustomOrderWizard catalog={catalog} legalLinks={[]} />);

  assert.doesNotMatch(page, /aria-label="مرحلهٔ قبل"/u);
});

test("the wizard starts un-hydrated", () => {
  assert.equal(initialWizardState(emptyDraft).hydrated, false);
});

test("a restore that found nothing only marks the wizard hydrated", () => {
  const before = initialWizardState(emptyDraft);
  const after = reduceWizard(catalog, before, { stored: null, type: "restore" });

  assert.deepEqual(after, { ...before, hydrated: true });
});

test("a restore with a stored draft applies it and marks the wizard hydrated", () => {
  const after = reduceWizard(catalog, initialWizardState(emptyDraft), {
    stored: { draft: completeDraft, filesDropped: true },
    type: "restore",
  });

  assert.equal(after.hydrated, true);
  assert.equal(after.filesDropped, true);
  assert.equal(after.draft.modelId, completeDraft.modelId);
});

test("an edit before the restore leaves the wizard un-hydrated", () => {
  const after = reduceWizard(catalog, initialWizardState(emptyDraft), { draft: completeDraft, type: "edit" });

  assert.equal(after.hydrated, false);
});
