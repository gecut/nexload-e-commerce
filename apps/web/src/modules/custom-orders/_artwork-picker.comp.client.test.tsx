import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderArtworkPicker } from "./_artwork-picker.comp.client";
import { checkArtworkFile, initialWizardState, reduceWizard } from "./_wizard-flow.util";
import { type CustomOrderCatalog, emptyDraft } from "./_wizard-state.util";

const settings = { allowedFileExtensions: ["png", "jpeg", "pdf", "ai", "svg", "eps"], maxFileSizeMb: 20 } as const;

// The reducer reads the catalog only to refresh errors; a refused file never reaches it.
const catalog = { decorationMethods: [], fabrics: [], models: [], settings, shippingMethods: [], sizes: [] } as unknown as CustomOrderCatalog;

const MB = 1024 * 1024;

function renderPicker(props: Partial<Parameters<typeof CustomOrderArtworkPicker>[0]> = {}) {
  return renderToStaticMarkup(
    <CustomOrderArtworkPicker
      error={undefined}
      onRemove={() => {}}
      onSelect={() => {}}
      pick={undefined}
      placementTitle="جلو"
      settings={settings}
      {...props}
    />,
  );
}

test("a 21 MB file is refused with «حجم فایل بیشتر از ۲۰ مگابایت است» and is not kept", () => {
  const message = checkArtworkFile({ name: "logo.png", size: 21 * MB }, settings);

  assert.equal(message, "حجم فایل بیشتر از ۲۰ مگابایت است");

  const before = { ...initialWizardState({ ...emptyDraft, placements: [{ code: "front", methodId: 10 }] }), stage: "placements" as const };
  const after = reduceWizard(catalog, before, { code: "front", message, type: "reject-file" });

  assert.equal(after.files, before.files);
  assert.deepEqual(after.files, {});
  assert.equal(after.rejections.front, "حجم فایل بیشتر از ۲۰ مگابایت است");

  const html = renderPicker({ error: after.rejections.front });

  assert.match(html, /حجم فایل بیشتر از ۲۰ مگابایت است/);
  assert.match(html, /انتخاب فایل طرح/);
  assert.doesNotMatch(html, /logo\.png/);
});

test("a .exe file is refused with «فرمت فایل مجاز نیست»", () => {
  assert.equal(checkArtworkFile({ name: "setup.exe", size: 1_000 }, settings), "فرمت فایل مجاز نیست");
});

test("an allowed file within the limit is kept, and .jpg counts as jpeg", () => {
  assert.equal(checkArtworkFile({ name: "logo.PNG", size: 20 * MB }, settings), null);
  assert.equal(checkArtworkFile({ name: "photo.jpg", size: 1_000 }, settings), null);
});

test("a kept file shows its name with replace and remove actions", () => {
  const html = renderPicker({ pick: { file: new File(["artwork"], "logo.pdf"), previewUrl: null } });

  assert.match(html, /logo\.pdf/);
  assert.match(html, /جایگزینی/);
  assert.match(html, /حذف/);
  assert.doesNotMatch(html, /انتخاب فایل طرح/);
});

test("a long file name keeps one line with the full name in its title", () => {
  const name = "logo-front-very-long-file-name-for-testing.png";
  const html = renderPicker({ pick: { file: new File(["artwork"], name), previewUrl: null } });

  assert.ok(html.includes(`class="block truncate font-semibold" title="${name}"`));
});
