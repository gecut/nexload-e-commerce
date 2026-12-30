"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import { customerNameError } from "./customer-name.util";

/** The name of a new customer: its two fields, their check and saving it. `onSaved` runs once the name is saved. */
export function useNewCustomerName({ onSaved }: { onSaved: () => void }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  /** Stays pending after it worked: the page or the caller goes on. */
  async function save() {
    if (isPending) return;
    const wrongName = customerNameError(firstName, lastName);

    if (wrongName) {
      setNotice({ text: wrongName, tone: "danger" });

      return;
    }

    setNotice(null);
    setPending(true);

    try {
      await browserApi.customers.completeProfile({ firstName, lastName });
      onSaved();
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
      setPending(false);
    }
  }

  return { firstName, isPending, lastName, notice, save, setFirstName, setLastName };
}

export type NewCustomerName = ReturnType<typeof useNewCustomerName>;
