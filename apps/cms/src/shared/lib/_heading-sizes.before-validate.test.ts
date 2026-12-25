import type { Field, FieldHook, RichTextField } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import configPromise from "../../payload.config";
import { keepHeadingSizes } from "./_heading-sizes.before-validate";
import { mapFields } from "./_map-fields.util";
import { configureRichTextEditor } from "./rich-text-editor.util";

const config = await configPromise;

const words = (text: string) => ({ detail: 0, format: 0, mode: "normal", style: "", text, type: "text", version: 1 });
const block = (type: string, extra: object = {}) => ({
  children: [words("متن")],
  direction: "rtl",
  format: "",
  indent: 0,
  type,
  version: 1,
  ...extra,
});
const textOf = (...children: object[]) => ({ root: { ...block("root"), children } });

const run = (hook: FieldHook, value: unknown) => hook({ value } as Parameters<FieldHook>[0]) as unknown;

test("every size that the editor does not know becomes the smaller one, at every depth", () => {
  const nested = block("list", { children: [block("listitem", { children: [block("heading", { tag: "h5" })] })] });
  const before = textOf(
    ...["h1", "h2", "h3", "h4", "h5", "h6"].map((tag) => block("heading", { tag })),
    block("paragraph"),
    nested,
  );
  const copy = structuredClone(before);
  const after = run(keepHeadingSizes, before);

  assert.deepEqual(after, textOf(
    ...["h3", "h2", "h3", "h3", "h3", "h3"].map((tag) => block("heading", { tag })),
    block("paragraph"),
    block("list", { children: [block("listitem", { children: [block("heading", { tag: "h3" })] })] }),
  ));
  assert.deepEqual(before, copy, "the stored value itself is not touched");
});

test("a text without such a heading comes back as the same object", () => {
  for (const value of [textOf(block("heading", { tag: "h2" }), block("paragraph")), textOf(), null, undefined, "x", {}]) {
    assert.equal(run(keepHeadingSizes, value), value);
  }
});

test("a node beside the changed heading stays the same object, with whatever is wrong in it", () => {
  const unknown = { type: "horizontalrule", version: 1 };
  const after = run(keepHeadingSizes, textOf(block("heading", { tag: "h4" }), unknown)) as ReturnType<typeof textOf>;

  assert.equal(after.root.children[1], unknown);
});

test("the hooks of a field stay, before the one for the headings", () => {
  const own: FieldHook = ({ value }) => value as unknown;
  const source: Field[] = [{ hooks: { afterRead: [own], beforeValidate: [own] }, name: "content", type: "richText" }];
  const [long] = configureRichTextEditor(source, "content", "long") as [RichTextField];
  const [short] = configureRichTextEditor(source, "content", "short") as [RichTextField];

  assert.deepEqual(long.hooks, { afterRead: [own], beforeValidate: [own, keepHeadingSizes] });
  assert.deepEqual(short.hooks, { afterRead: [own], beforeValidate: [own] });
});

/** The text of a page or of a global in the built config, with everything that the plugins did to it. */
function builtText(slug: string, wanted: string): RichTextField {
  const entity = [...config.collections, ...config.globals].find((one) => one.slug === slug);
  const found: RichTextField[] = [];

  assert.ok(entity, slug);
  mapFields(entity.fields as Field[], (field, path) => {
    if (field.type === "richText" && path === wanted) found.push(field);

    return field;
  });

  assert.equal(found.length, 1, `${slug}.${wanted}`);

  return found[0] as RichTextField;
}

async function answerOf(field: RichTextField, value: unknown): Promise<unknown> {
  const options = { ...field, data: {}, req: { payload: { config }, t: (key: string) => key }, siblingData: {} };

  return field.validate?.(value as never, options as never);
}

for (const [slug, path] of [
  ["articles", "content"],
  ["pages", "content"],
  ["products", "description"],
  ["legal-pages", "terms.content"],
] as const) {
  test(`${slug}.${path}: a stored heading of size 4 passes, and another wrong node is still refused`, async () => {
    const field = builtText(slug, path);
    const heal = async (value: unknown) => {
      let healed = value;

      for (const hook of field.hooks?.beforeValidate ?? []) healed = await run(hook, healed);

      return healed;
    };
    const stored = textOf(block("heading", { tag: "h4" }));

    assert.match(String(await answerOf(field, stored)), /Heading tag must be one of h2, h3/u);
    assert.equal(await answerOf(field, await heal(stored)), true);

    const oldLink = block("link", { fields: { linkType: "internal", newTab: false, url: "" }, id: "a", version: 3 });
    const mixed = textOf(block("heading", { tag: "h4" }), block("paragraph", { children: [oldLink] }));

    assert.match(String(await answerOf(field, await heal(mixed))), /link node failed to validate/u);
  });
}
