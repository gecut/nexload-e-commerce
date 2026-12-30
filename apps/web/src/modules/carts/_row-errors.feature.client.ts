"use client";

import { useCallback, useState } from "react";
import { match } from "ts-pattern";

import type { CartOutcome } from "./_mutations.service";
import type { CartItemId } from "./_state.types";

/** The last failure of each cart row, keyed by its line id. */
export type CartRowErrors = Readonly<Record<string, string>>;

export function cartRowErrorsAfter(
  errors: CartRowErrors,
  itemId: CartItemId,
  outcome: CartOutcome,
): CartRowErrors {
  const key = String(itemId);

  return match(outcome)
    .with({ ok: true }, () => {
      const { [key]: _cleared, ...rest } = errors;

      return rest;
    })
    .with({ ok: false }, ({ message }) => ({ ...errors, [key]: message }))
    .exhaustive();
}

/** Row failures for a list of cart lines: `track` waits for a change and keeps its failure next to the row. */
export function useCartRowErrors() {
  const [errors, setErrors] = useState<CartRowErrors>({});

  const track = useCallback(
    async (itemId: CartItemId, change: Promise<CartOutcome>) => {
      const outcome = await change;
      setErrors((current) => cartRowErrorsAfter(current, itemId, outcome));
    },
    [],
  );

  return {
    errorOf: (itemId: CartItemId) => errors[String(itemId)] ?? null,
    track,
  };
}
