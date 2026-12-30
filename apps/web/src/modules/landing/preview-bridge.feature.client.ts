"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { isKeyBlocked, isPressBlocked } from "./_preview-guard.util";

/** The window of the panel: the page that frames this one, or the one that opened it. Null outside the panel. */
function panelWindow(): null | Window {
  if (window.parent !== window) return window.parent;

  return window.opener as null | Window;
}

function isDocumentEvent(data: unknown): boolean {
  return typeof data === "object" && data !== null && "type" in data
    && data.type === "payload-document-event";
}

function block(event: Event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

function guardPress(event: Event) {
  if (event.target instanceof Element && isPressBlocked(event.target)) block(event);
}

/** Hides the press from the buttons, which act on it before any click, and leaves dragging a row alone. */
function guardPointer(event: Event) {
  if (event.target instanceof Element && isPressBlocked(event.target)) event.stopImmediatePropagation();
}

function guardKey(event: KeyboardEvent) {
  if (event.target instanceof Element && isKeyBlocked(event.target, event.key)) block(event);
}

/**
 * Connects the preview with the panel. It says once that the page is ready, reads the draft again
 * after each save, and keeps every control that would leave the page or change data from working.
 */
export function useLandingPreviewBridge(): void {
  const router = useRouter();

  useEffect(() => {
    const panel = panelWindow();
    const refreshAfterSave = (event: MessageEvent<unknown>) => {
      if (panel !== null && event.source === panel && isDocumentEvent(event.data)) router.refresh();
    };

    window.addEventListener("message", refreshAfterSave);
    // The panel compares our origin with its preview address. The message carries nothing private, and
    // the storefront does not know the public address of the panel, so any receiver may read it.
    panel?.postMessage({ ready: true, type: "payload-live-preview" }, "*");

    return () => window.removeEventListener("message", refreshAfterSave);
  }, [router]);

  useEffect(() => {
    // Capture on the window runs before every handler of the page, those of React included.
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };

    window.addEventListener("click", guardPress, options);
    window.addEventListener("auxclick", guardPress, options);
    window.addEventListener("pointerdown", guardPointer, options);
    window.addEventListener("pointerup", guardPointer, options);
    window.addEventListener("keydown", guardKey, options);
    window.addEventListener("submit", block, options);

    return () => listeners.abort();
  }, []);
}
