"use client";

import { useForm, useFormProcessing, useFormSubmitted } from "@payloadcms/ui";
import { useEffect } from "react";

const isDrawn = (element: Element) => element.getClientRects().length > 0;

/**
 * After a refused save the page goes to the first wrong field: on a phone it is often off the screen, and a person sees
 * only that nothing was saved. When every wrong field stands in a closed tab or section, the page goes to its mark.
 */
export function FirstWrongField() {
  const { formRef } = useForm();
  const isProcessing = useFormProcessing();
  const isRefused = useFormSubmitted();

  useEffect(() => {
    if (isProcessing || !isRefused) return;

    // The messages are drawn after the form has said that the save is over.
    const timeout = setTimeout(() => {
      const [message] = [".field-error", ".error-pill"].flatMap((name) => (
        [...formRef.current.querySelectorAll(name)].filter(isDrawn)
      ));

      message?.scrollIntoView({ block: "center" });
    }, 100);

    return () => {
      clearTimeout(timeout);
    };
  }, [formRef, isProcessing, isRefused]);

  return null;
}
