"use client";

import { useEffect, useRef } from "react";

export type SearchShortcutEvent = Pick<
  KeyboardEvent,
  "altKey" | "code" | "ctrlKey" | "defaultPrevented" | "isComposing" | "key" | "metaKey" | "preventDefault" | "shiftKey"
> & { target: EventTarget | null };

const EDITABLE_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA"]);

/** A field the visitor types into: the shortcut must never steal its `/`. */
function isEditable(target: EventTarget | null): boolean {
  if (target === null || typeof target !== "object") return false;

  const element = target as Partial<HTMLElement>;

  return EDITABLE_TAGS.has(element.tagName ?? "") || element.isContentEditable === true;
}

function isSearchShortcut(event: SearchShortcutEvent): boolean {
  if (event.defaultPrevented || event.isComposing || event.altKey) return false;

  // `code` keeps ⌘K working on a Persian layout, where the K key reads «ن».
  if (event.metaKey || event.ctrlKey) return event.key.toLowerCase() === "k" || event.code === "KeyK";

  return event.key === "/" || (event.code === "Slash" && !event.shiftKey);
}

/**
 * Calls `focus` for `/`, ⌘K or Ctrl+K, unless the key was typed into a field. `focus` returns
 * whether focus landed; only then is the key taken from the browser (Quick Find, the address bar).
 */
export function handleSearchShortcut(event: SearchShortcutEvent, focus: () => boolean): void {
  if (!isSearchShortcut(event) || isEditable(event.target)) return;

  if (focus()) event.preventDefault();
}

/** Focuses the search field from anywhere on the page with `/`, ⌘K or Ctrl+K. */
export function useSearchShortcut(focus: () => boolean): void {
  const latest = useRef(focus);

  useEffect(() => {
    latest.current = focus;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleSearchShortcut(event, () => latest.current());

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}
