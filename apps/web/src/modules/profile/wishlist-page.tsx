"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { AccountAccessState } from "@/shared/ui/account-access-state";
import { ProductCard } from "@/shared/ui/product-card";

type Product = Awaited<ReturnType<typeof api.wishlist.list>>[number];

export function WishlistPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try { setProducts(await api.wishlist.list({})); }
    catch (error) { setMessage(readableApiError(error)); }
  }, []);

  useEffect(() => {
    let active = true;
    void api.wishlist.list({}).then((nextProducts) => {
      if (active) setProducts(nextProducts);
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    });
    return () => { active = false; };
  }, []);

  async function remove(productId: Product["id"]) {
    try { await api.wishlist.toggle({ productId }); await refresh(); }
    catch (error) { setMessage(readableApiError(error)); }
  }

  if (!products) return <AccountAccessState message={message} />;
  return <div><header><span className="text-sm font-black text-accent">مدل‌های ذخیره‌شده</span><h1 className="mt-2 text-3xl font-black md:text-5xl">علاقه‌مندی‌ها</h1></header>{products.length > 0 ? <ul className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{products.map((product) => <li key={String(product.id)} className="relative"><ProductCard product={product} /><button className="absolute end-3 top-3 z-20 rounded-full bg-background/95 px-3 py-2 text-xs font-black text-danger shadow-md" onClick={() => void remove(product.id)} type="button">حذف</button></li>)}</ul> : <div className="mt-8 rounded-3xl border border-dashed p-12 text-center"><h2 className="text-xl font-black">فهرست شما خالی است</h2><p className="mt-2 text-sm text-foreground/60">در صفحه محصول، نشان قلب را انتخاب کنید.</p><Link className="mt-5 inline-flex rounded-xl bg-accent px-5 py-3 font-black text-background" href="/shop">مشاهده محصولات</Link></div>}{message ? <p aria-live="polite" className="mt-5 rounded-xl bg-overlay p-3 text-sm">{message}</p> : null}</div>;
}
