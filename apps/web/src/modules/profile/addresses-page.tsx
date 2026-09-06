"use client";

import { useCallback, useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { AccountAccessState } from "@/shared/ui/account-access-state";
import { CheckIcon } from "@/shared/ui/icons";


type Address = Awaited<ReturnType<typeof api.customers.listAddresses>>[number];

const emptyForm = {
  city: "",
  fullAddress: "",
  label: "",
  phone: "",
  postalCode: "",
  province: "",
  receiverName: "",
};

export function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<Address["id"] | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setAddresses(await api.customers.listAddresses({}));
      setMessage(null);
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }, []);

  useEffect(() => {
    let active = true;
    void api.customers.listAddresses({}).then((nextAddresses) => {
      if (!active) return;
      setAddresses(nextAddresses);
      setMessage(null);
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    });
    return () => { active = false; };
  }, []);

  function edit(address: Address) {
    setEditingId(address.id);
    setForm({
      city: address.city,
      fullAddress: address.fullAddress,
      label: address.label ?? "",
      phone: address.phone ?? "",
      postalCode: address.postalCode ?? "",
      province: address.province,
      receiverName: address.receiverName,
    });
    window.scrollTo({ behavior: "smooth", top: 0, });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      if (editingId !== null) await api.customers.updateAddress({ addressId: editingId, ...form, });
      else await api.customers.createAddress(form);
      setForm(emptyForm);
      setEditingId(null);
      await refresh();
      setMessage("نشانی با موفقیت ذخیره شد.");
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  async function remove(addressId: Address["id"]) {
    setPending(true);
    try {
      await api.customers.removeAddress({ addressId });
      await refresh();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  if (addresses === null) return <AccountAccessState message={message} />;
  return (
    <div>
      <header><span className="text-sm font-black text-accent">تحویل سفارش</span><h1 className="mt-2 text-3xl font-black md:text-5xl">نشانی‌های من</h1><p className="mt-3 text-sm leading-7 text-foreground/60">نشانی پیش‌فرض در شروع تسویه حساب انتخاب می‌شود.</p></header>
      <div className="mt-8 grid gap-7 xl:grid-cols-[1fr_.9fr]">
        <section><h2 className="text-xl font-black">نشانی‌های ذخیره‌شده</h2>{addresses.length > 0 ? <ul className="mt-4 grid gap-4">{addresses.map((address) => <li key={String(address.id)} className="rounded-3xl border bg-background p-5 shadow-[0_10px_35px_rgb(20_28_105_/_0.04)]"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-black">{address.label || address.receiverName}</h3>{address.isDefault ? <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1.5 text-xs font-black text-success"><CheckIcon className="size-4" />پیش‌فرض</span> : null}</div><p className="mt-3 text-sm leading-7 text-foreground/58">{address.province}، {address.city}، {address.fullAddress}</p><p className="mt-2 text-xs text-foreground/60" dir="ltr">{address.phone} · {address.postalCode}</p><div className="mt-5 flex flex-wrap gap-2 text-xs font-black">{!address.isDefault ? <button className="rounded-lg bg-accent/8 px-3 py-2 text-accent" disabled={pending} onClick={() => void api.customers.setDefaultAddress({ addressId: address.id }).then(refresh).catch((error) => setMessage(readableApiError(error)))} type="button">انتخاب پیش‌فرض</button> : null}<button className="rounded-lg border px-3 py-2" onClick={() => edit(address)} type="button">ویرایش</button><button className="rounded-lg border px-3 py-2 text-danger" disabled={pending} onClick={() => void remove(address.id)} type="button">حذف</button></div></li>)}</ul> : <div className="mt-4 rounded-3xl border border-dashed p-8 text-center text-sm text-foreground/60">هنوز نشانی ثبت نشده است.</div>}</section>

        <section className="rounded-3xl border bg-background p-5 shadow-[0_16px_50px_rgb(20_28_105_/_0.06)] xl:sticky xl:top-28"><h2 className="text-xl font-black">{editingId !== null ? "ویرایش نشانی" : "افزودن نشانی"}</h2><form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void submit(event)}><Field label="عنوان نشانی"><input className="field" maxLength={100} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value, }))} placeholder="خانه یا محل کار" value={form.label} /></Field><Field label="نام گیرنده"><input autoComplete="name" className="field" onChange={(event) => setForm((current) => ({ ...current, receiverName: event.target.value, }))} required value={form.receiverName} /></Field><Field label="شماره تماس"><input autoComplete="tel" className="field" dir="ltr" inputMode="tel" onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value, }))} required value={form.phone} /></Field><Field label="کد پستی"><input autoComplete="postal-code" className="field" dir="ltr" inputMode="numeric" onChange={(event) => setForm((current) => ({ ...current, postalCode: event.target.value, }))} pattern="[0-9]{10}" required value={form.postalCode} /></Field><Field label="استان"><input className="field" onChange={(event) => setForm((current) => ({ ...current, province: event.target.value, }))} required value={form.province} /></Field><Field label="شهر"><input className="field" onChange={(event) => setForm((current) => ({ ...current, city: event.target.value, }))} required value={form.city} /></Field><Field className="sm:col-span-2" label="نشانی کامل"><textarea className="field min-h-28" onChange={(event) => setForm((current) => ({ ...current, fullAddress: event.target.value, }))} required value={form.fullAddress} /></Field><button className="min-h-13 rounded-xl bg-accent px-5 font-black text-background disabled:opacity-50 sm:col-span-2" disabled={pending} type="submit">{pending ? "در حال ذخیره…" : editingId !== null ? "ذخیره تغییرات" : "افزودن نشانی"}</button>{editingId !== null ? <button className="text-sm font-black text-foreground/60 sm:col-span-2" onClick={() => { setEditingId(null); setForm(emptyForm); }} type="button">انصراف از ویرایش</button> : null}</form>{message ? <p aria-live="polite" className="mt-4 rounded-xl bg-overlay px-4 py-3 text-sm leading-7">{message}</p> : null}</section>
      </div>
    </div>
  );
}

function Field({ children, className = "", label }: { children: React.ReactNode; className?: string; label: string }) {
  return <label className={`grid gap-2 text-sm font-black ${className}`}>{label}{children}</label>;
}
