"use client";

import { Alert, Button } from "@heroui/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";


import { AccountAsyncState, AccountEmptyState, AccountPageHeader, ConfirmActionDialog } from "./_account-ui";

import { api, readableApiError } from "@/shared/lib/api.client";
import { ProductCard } from "@/shared/ui/product-card";


type Product = Awaited<ReturnType<typeof api.wishlist.list>>[number];

export function WishlistPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const refresh = useCallback(async () => {
    try { setProducts(await api.wishlist.list({})); setMessage(null); }
    catch (error) { setMessage(readableApiError(error)); }
  }, []);

  useEffect(() => { let active = true; void api.wishlist.list({}).then((next) => { if (active) setProducts(next); }).catch((error) => { if (active) setMessage(readableApiError(error)); }); return () => { active = false; }; }, []);

  async function removeProduct() {
    if (!deletingProduct) return;
    setPending(true); setMessage(null);
    try { await api.wishlist.toggle({ productId: deletingProduct.id }); setDeletingProduct(null); await refresh(); }
    catch (error) { setMessage(readableApiError(error)); }
    finally { setPending(false); }
  }

  if (!products) return <AccountAsyncState message={message} />;
  return <div className="grid gap-6"><AccountPageHeader eyebrow="مدل‌های ذخیره‌شده" title="علاقه‌مندی‌ها" />{message ? <Alert status="danger"><Alert.Content><Alert.Description>{message}</Alert.Description></Alert.Content></Alert> : null}{products.length > 0 ? <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{products.map((product) => <li key={String(product.id)} className="grid gap-2"><ProductCard product={product} /><Button isDisabled={pending} onPress={() => setDeletingProduct(product)} size="sm" variant="danger">حذف از علاقه‌مندی‌ها</Button></li>)}</ul> : <AccountEmptyState action={<Link href="/shop"><Button variant="primary">مشاهده محصولات</Button></Link>} description="در صفحهٔ محصول، نشان قلب را انتخاب کنید تا بعداً آن را پیدا کنید." title="فهرست شما خالی است" />}<ConfirmActionDialog actionLabel="حذف از فهرست" description="این محصول از علاقه‌مندی‌های شما حذف می‌شود." isOpen={deletingProduct !== null} isPending={pending} onConfirm={removeProduct} onOpenChange={(open) => { if (!open) setDeletingProduct(null); }} title="حذف این محصول؟" /></div>;
}
