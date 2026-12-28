import type { ArrayFieldClientProps, ClientConfig, FormState } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider, Form, ServerFunctionsProvider, UploadHandlersProvider } from "@payloadcms/ui";
import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";
import { type ReactNode } from "react";

import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { SectionRow } from "./_section-row.comp.client";
import { SectionList } from "./section-list.comp.client";

const config = { collections: [], globals: [], routes: { admin: "/admin", api: "/api" } } as unknown as ClientConfig;
const initialState = {
  heroVariant: { value: "compact" },
  sections: { rows: defaultHomeSections.map(({ key }) => ({ id: key })), value: defaultHomeSections.length },
  ...Object.fromEntries(defaultHomeSections.flatMap(({ key, variant, visible }, index) => [
    [`sections.${index}.key`, { value: key }],
    [`sections.${index}.variant`, { value: variant }],
    [`sections.${index}.visible`, { value: visible }],
  ])),
} as FormState;

/** The markup inside the form of the page. */
const render = (node: ReactNode) => renderCard(
  <ConfigProvider config={config}>
    <ServerFunctionsProvider serverFunction={() => Promise.resolve({})}>
      <UploadHandlersProvider>
        <Form initialState={initialState}>{node}</Form>
      </UploadHandlersProvider>
    </ServerFunctionsProvider>
  </ConfigProvider>,
);

const html = render(
  <SectionList {...{ field: { label: "بخش‌های صفحه اصلی", name: "sections", type: "array" }, path: "sections" } as ArrayFieldClientProps} />,
);
const rows = html.split("<li>").slice(1);

void test("the first section stands above the others in the same list, with its shape and no other place", () => {
  assert.equal(rows.length, 10);
  assert.equal(textOf(rows[0] ?? ""), "|بخش اول|شکل بخش اول|همیشه اول است و پنهان نمی‌شود.|");
  assert.doesNotMatch(rows[0] ?? "", /<button[^>]*panel-button|type="checkbox"/u);
});

void test("a section has a choice of shape only when it has more than one", () => {
  const withChoice = rows.filter((row) => row.includes("شکل ")).map((row) => textOf(row).split("|")[1]);

  assert.deepEqual(withChoice, ["بخش اول", "دسته‌بندی‌ها", "محصولات تازه", "بنر", "مقاله‌ها"]);
});

void test("every section has one box to show it and two buttons with its name", () => {
  const sections = rows.slice(1);

  for (const row of sections) {
    assert.equal(row.match(/type="checkbox"/gu)?.length, 1);
    assert.match(row, /role="group"/u);
  }
  assert.equal(textOf(sections[1] ?? "").includes("|بالاتر| برندها|پایین‌تر| برندها|"), true);
});

void test("a section at an end of the list cannot leave it", () => {
  const waiting = (isFirst: boolean, isLast: boolean) => {
    const row = render(<SectionRow isFirst={isFirst} isLast={isLast} isLocked={false} onMove={() => {}} path="sections.1" />);

    // The button is marked and not switched off, so the keyboard keeps its place on it.
    assert.doesNotMatch(row, /<button[^>]* disabled/u);

    return [...row.matchAll(/<button(?<attributes>[^>]*)>/gu)].map(({ groups }) => /aria-disabled="true"/u.test(groups?.attributes ?? ""));
  };

  assert.deepEqual(waiting(true, false), [true, false]);
  assert.deepEqual(waiting(false, false), [false, false]);
  assert.deepEqual(waiting(false, true), [false, true]);
});

void test("the list offers nothing to add, remove or drag", () => {
  assert.doesNotMatch(html, /array-field|draggable|افزودن|حذف/u);
});
