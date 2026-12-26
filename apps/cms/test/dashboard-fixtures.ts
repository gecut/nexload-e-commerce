import type { TestContext } from "node:test";
import type { WidgetServerProps } from "payload";

import assert from "node:assert/strict";

import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { fixtureStaffUser } from "./commerce-fixtures";

/** Test-only fixtures for the widgets of the start page. */

/** Whatever collection a widget asks for, the person may read it. */
const readEverything = new Proxy({}, { get: () => ({ fields: true, read: true }) });

const router = { prefetch: () => {}, push: () => {}, replace: () => {} } as unknown as AppRouterInstance;

/** A database that gives a transaction and answers every statement through `execute`. */
export const createStubDatabase = (execute: () => Promise<unknown> = async () => ({ rows: [] })) => ({
  beginTransaction: async () => "transaction",
  rollbackTransaction: async () => {},
  sessions: { transaction: { db: { execute } } },
});

/**
 * Checks a widget, a count or a search whose reads never answer: after 5 seconds, and not before, it gives a result.
 * The clock is a mocked one.
 */
export async function resultAfterTimeLimit<Result>({ mock }: TestContext, run: () => Promise<Result>): Promise<Result> {
  let isSettled = false;

  mock.timers.enable({ apis: ["setTimeout"] });

  const result = run().finally(() => { isSettled = true; });

  mock.timers.tick(4999);
  await new Promise(setImmediate);
  assert.equal(isSettled, false);
  mock.timers.tick(1);

  return result;
}

/** What Payload gives to a widget, with a stub of the parts of `payload` that the test needs. */
export function createWidgetProps(role: "admin" | "employee", payload: object): WidgetServerProps {
  const user = fixtureStaffUser(role);

  return {
    permissions: { collections: readEverything, globals: readEverything },
    req: { payload: { db: createStubDatabase(), ...payload }, user },
    user,
    widgetSlug: "fixture",
  } as unknown as WidgetServerProps;
}

/** The markup of a card. Payload's links need a router. */
export function renderCard(node: ReactNode): string {
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, node));
}

/** The texts of the markup in their order, with one `|` between them. */
export const textOf = (html: string) => html.replace(/<[^>]*>/gu, "|").replace(/\|+/gu, "|");

/** The address and the text of every link in the markup, in their order. */
export const linksOf = (html: string) => (
  [...html.matchAll(/<a (?<attributes>[^>]*)>(?<content>.*?)<\/a>/gu)].map(({ groups }) => ({
    href: /href="(?<href>[^"]*)"/u.exec(groups?.attributes ?? "")?.groups?.href,
    text: (groups?.content ?? "").replace(/<[^>]*>/gu, " ").replace(/\s+/gu, " ").trim(),
  }))
);

/** The colour of every counted row in the markup, in their order. */
export const tonesOf = (html: string) => (
  [...html.matchAll(/queue-count--(?<tone>[\w-]+)/gu)].map(({ groups }) => groups?.tone)
);
