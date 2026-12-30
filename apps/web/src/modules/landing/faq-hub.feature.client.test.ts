import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import type { LandingData } from "./_data.types";

import { useLandingFaqHub } from "./faq-hub.feature.client";

const faqs = [
  { answer: null, category: "shipping", id: 1, question: "ارسال چند روز طول می‌کشد؟" },
  { answer: null, category: "general", id: 2, question: "فروشگاه حضوری دارید؟" },
  { answer: null, category: "shipping", id: 3, question: "هزینهٔ ارسال چقدر است؟" },
] as unknown as LandingData["faqs"];

const idsOf = (list: LandingData["faqs"]) => list.map(({ id }) => id);

test("the visitor sees every question first, and only the topics that have one", async () => {
  const page = await runFeature(() => useLandingFaqHub(faqs));

  assert.deepEqual(page.now.categories, [
    { id: "all", label: "همه پرسش‌ها" },
    { id: "shipping", label: "ارسال و تحویل" },
    { id: "general", label: "عمومی" },
  ]);
  assert.equal(page.now.category, "all");
  assert.deepEqual(idsOf(page.now.faqs), [1, 2, 3]);
  await page.close();
});

test("a topic leaves its own questions, and the first topic brings all of them back", async () => {
  const page = await runFeature(() => useLandingFaqHub(faqs));

  await page.act(({ setCategory }) => setCategory("shipping"));
  assert.equal(page.now.category, "shipping");
  assert.deepEqual(idsOf(page.now.faqs), [1, 3]);

  await page.act(({ setCategory }) => setCategory("all"));
  assert.deepEqual(idsOf(page.now.faqs), [1, 2, 3]);
  await page.close();
});

test("a topic without a question shows all of them, never an empty list", async () => {
  const page = await runFeature(() => useLandingFaqHub(faqs));

  await page.act(({ setCategory }) => setCategory("pricing"));

  assert.deepEqual(idsOf(page.now.faqs), [1, 2, 3]);
  await page.close();
});
