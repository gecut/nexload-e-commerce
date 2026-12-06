import assert from "node:assert/strict";
import test from "node:test";

import { legalPageDefaultTitles } from "@repo/schema/content/legal-pages";

import type { writeCmsEvent } from "../../shared/lib/logging.service";

import { parseLegalPages, readLegalPages } from "./legal-pages";

test("a never saved global reads every title as the seeded one without a fallback report", () => {
  const { fallbacks, pages, } = parseLegalPages({},);

  assert.equal(pages.terms.title, legalPageDefaultTitles.terms,);
  assert.equal(pages.privacy.title, legalPageDefaultTitles.privacy,);
  assert.equal(pages.returns.title, legalPageDefaultTitles.returns,);
  assert.deepEqual(fallbacks, [],);
},);

test("a saved group with null fields reads without a fallback report", () => {
  const { fallbacks, pages, } = parseLegalPages({
    terms: { content: null, seoDescription: null, seoTitle: null, title: null, updatedOn: null, },
  },);

  assert.equal(pages.terms.title, legalPageDefaultTitles.terms,);
  assert.deepEqual(fallbacks, [],);
},);

test("a valid stored page is read as stored", () => {
  const { fallbacks, pages, } = parseLegalPages({
    privacy: { seoTitle: "سئو", title: "حریم شخصی", },
  },);

  assert.equal(pages.privacy.title, "حریم شخصی",);
  assert.equal(pages.privacy.seoTitle, "سئو",);
  assert.deepEqual(fallbacks, [],);
},);

test("an invalid stored title reads as the seeded title and is reported by field name", () => {
  const { fallbacks, pages, } = parseLegalPages({ returns: { title: 42, }, },);

  assert.equal(pages.returns.title, legalPageDefaultTitles.returns,);
  assert.deepEqual(fallbacks, ["returns.title"],);
},);

test("an invalid stored seo title and date read as null and are reported", () => {
  const { fallbacks, pages, } = parseLegalPages({
    terms: { seoTitle: { not: "text", }, updatedOn: "not-a-date", },
  },);

  assert.equal(pages.terms.seoTitle, null,);
  assert.equal(pages.terms.updatedOn, null,);
  assert.deepEqual(fallbacks.toSorted(), ["terms.seoTitle", "terms.updatedOn"],);
},);

test("a group that is not an object reads as an empty group and is reported", () => {
  const { fallbacks, pages, } = parseLegalPages({ terms: "broken", privacy: [], },);

  assert.equal(pages.terms.title, legalPageDefaultTitles.terms,);
  assert.equal(pages.privacy.title, legalPageDefaultTitles.privacy,);
  assert.deepEqual(fallbacks, ["terms", "privacy"],);
},);

function requestReading(global: unknown,) {
  return { payload: { findGlobal: () => Promise.resolve(global,), }, } as unknown as Parameters<typeof readLegalPages>[0];
}

type LogCall = Parameters<typeof writeCmsEvent>;

function recordedLog() {
  const calls: LogCall[] = [];

  return { calls, log: (...call: LogCall) => { calls.push(call,); }, };
}

test("invalid stored data writes one warn event with field names and no stored value", async () => {
  const { calls, log, } = recordedLog();

  await readLegalPages(requestReading({ terms: { title: 42, }, },), log,);

  assert.deepEqual(calls.map(([level, fields,]) => [level, fields,]), [
    ["warn", { event: "content.legal-pages.fallback-used", failed: 1, scope: "terms.title", },],
  ],);
},);

test("valid stored data writes no log event", async () => {
  const { calls, log, } = recordedLog();

  await readLegalPages(requestReading({ terms: { title: "قوانین", }, },), log,);

  assert.equal(calls.length, 0,);
},);
