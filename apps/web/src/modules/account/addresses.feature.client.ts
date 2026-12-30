"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { AddressPayload } from "./address.schema";
import type { AccountAddress } from "./profile.types";

type AddressId = AccountAddress["id"];

/** The addresses of the member: saving one, deleting one and choosing the default. */
export function useAccountAddresses(initial: AccountAddress[]) {
  const [addresses, setAddresses] = useState(initial);
  const [isSaving, setSaving] = useState(false);
  const [pendingAddressId, setPendingAddressId] = useState<AddressId | null>(
    null,
  );
  const [notice, setNotice] = useState<Notice | null>(null);

  /** Tells what was done as soon as the list is read again; when that fails, the page still shows the old list. */
  async function readAfter(done: string) {
    try {
      setAddresses(await browserApi.customers.listAddresses({}));
      setNotice({ text: `${done}.`, tone: "success" });
    } catch {
      // The API client logged the failure.
      setNotice({ text: `${done}، اما فهرست تازه خوانده نشد. صفحه را دوباره باز کنید.`, tone: "warning" });
    }
  }

  async function readSaved() {
    await readAfter("نشانی ذخیره شد");
    setSaving(false);
  }

  async function readRemoved() {
    await readAfter("نشانی حذف شد");
    setPendingAddressId(null);
  }

  /** Changes the address, or adds one for `null`. True as soon as the shop has it; the list is read again after that. */
  async function save(addressId: AddressId | null, payload: AddressPayload): Promise<boolean> {
    if (isSaving) return false;
    setSaving(true);
    setNotice(null);
    try {
      if (addressId === null) {
        await browserApi.customers.createAddress(payload);
      } else {
        await browserApi.customers.updateAddress({ addressId, ...payload });
      }
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
      setSaving(false);

      return false;
    }
    void readSaved();

    return true;
  }

  /** True as soon as the address is deleted; the list is read again after that. */
  async function remove(addressId: AddressId): Promise<boolean> {
    if (pendingAddressId !== null) return false;
    setPendingAddressId(addressId);
    setNotice(null);
    try {
      await browserApi.customers.removeAddress({ addressId });
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
      setPendingAddressId(null);

      return false;
    }
    void readRemoved();

    return true;
  }

  async function setDefault(addressId: AddressId) {
    if (pendingAddressId !== null) return;
    setPendingAddressId(addressId);
    setNotice(null);
    try {
      await browserApi.customers.setDefaultAddress({ addressId });
      await readAfter("نشانی پیش‌فرض تغییر کرد");
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPendingAddressId(null);
    }
  }

  return {
    addresses,
    clearNotice: () => setNotice(null),
    /** What the default address is for. */
    explanation: "نشانی پیش‌فرض در شروع تسویه حساب انتخاب می‌شود.",
    /** An address is being saved, or the list is being read after that. */
    isSaving,
    notice,
    /** The address that is being deleted or made the default; until it is done, another one has to wait. */
    pendingAddressId,
    remove,
    save,
    setDefault,
  };
}
