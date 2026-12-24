import type { WidgetServerProps } from "payload";

import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { fixtureStaffUser } from "./commerce-fixtures";

/** Test-only fixtures for the widgets of the start page. */

/** Whatever collection a widget asks for, the person may read it. */
const readEverything = new Proxy({}, { get: () => ({ fields: true, read: true }) });

const router = { prefetch: () => {}, push: () => {}, replace: () => {} } as unknown as AppRouterInstance;

/** What Payload gives to a widget, with a stub of the parts of `payload` that the test needs. */
export function createWidgetProps(role: "admin" | "employee", payload: object): WidgetServerProps {
  const user = fixtureStaffUser(role);

  return {
    permissions: { collections: readEverything, globals: readEverything },
    req: { payload, user },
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
