"use client";

import { CheckCircle, ShareCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useEffect, useState } from "react";

import { TextButton } from "@/shared/ui";

export type ShareLinkProps = {
  productTitle: string;
};

/** How long the copied confirmation stays before the label returns. */
const copiedDurationMs = 2500;

/**
 * A quiet text action beside the title: the native share sheet, or a copied link where there is none.
 * Write-only clipboard access: nothing reads the visitor's clipboard.
 */
export function ShareLink({ productTitle }: ShareLinkProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), copiedDurationMs);

    return () => window.clearTimeout(timer);
  }, [copied]);

  async function share() {
    // Read before the `share` check: in its else branch TypeScript narrows `navigator` to `never`.
    const { clipboard } = navigator;

    try {
      if ("share" in navigator) {
        await navigator.share({ title: productTitle, url: window.location.href });

        return;
      }
      await clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      // The visitor closed the share sheet, or the clipboard refused: nothing to report.
    }
  }

  return (
    <TextButton
      aria-label={copied ? "لینک محصول کپی شد" : "اشتراک‌گذاری محصول"}
      className="text-muted pointer-fine:hover:text-foreground type-caption inline-flex cursor-pointer items-center gap-1 transition-colors duration-fast ease-standard"
      onPress={() => void share()}
      type="button"
    >
      {copied ? (
        <CheckCircle aria-hidden="true" className="text-success-soft-foreground size-4" />
      ) : (
        <ShareCircle aria-hidden="true" className="size-4" />
      )}
      <span>{copied ? "کپی شد" : "اشتراک"}</span>
    </TextButton>
  );
}
