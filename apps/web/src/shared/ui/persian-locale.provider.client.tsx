"use client";

import type { ReactNode } from "react";

import { I18nProvider } from "@heroui/react";

export type PersianLocaleProviderProps = {
  children: ReactNode;
};

/**
 * React Aria reads direction and number format from this locale: arrow keys
 * in horizontal radio groups and tabs follow RTL, and its own number output
 * (progress and slider value text) uses Persian digits. Money and other
 * display numbers do not use it; they go through the persian formatters.
 */
export function PersianLocaleProvider({ children }: PersianLocaleProviderProps) {
  return <I18nProvider locale="fa-IR">{children}</I18nProvider>;
}
