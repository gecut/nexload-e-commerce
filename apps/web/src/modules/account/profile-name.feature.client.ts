"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { customerNameError } from "@/modules/auth/features";
import { browserApi, readableApiError } from "@/shared/lib/client";

export type AccountProfileNameOptions = {
  onUpdated: (fullName: string) => void;
};

/** The form that changes the name of the member. */
export function useAccountProfileName({ onUpdated }: AccountProfileNameOptions) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function submit() {
    if (isPending) return;
    const wrongName = customerNameError(firstName, lastName);

    if (wrongName) {
      setNotice({ text: wrongName, tone: "danger" });

      return;
    }

    setNotice(null);
    setPending(true);

    try {
      const result = await browserApi.customers.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });

      onUpdated(result.fullName);
      setFirstName("");
      setLastName("");
      setNotice({ text: "نام شما به‌روز شد.", tone: "success" });
      router.refresh();
    } catch (cause) {
      setNotice({ text: readableApiError(cause), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return { firstName, isPending, lastName, notice, setFirstName, setLastName, submit };
}
