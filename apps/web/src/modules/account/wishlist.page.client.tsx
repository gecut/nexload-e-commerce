"use client";

import { Button } from "@heroui/react";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { useCallback, useState } from "react";

import { browserApi, readableApiError } from "@/shared/lib/client";
import { EmptyState, LinkButton, PageHeader, ProductCard, StatusMessage } from "@/shared/ui";

import type { WishlistProduct } from "./profile.types";

import { ConfirmActionDialog } from "./confirm-action-dialog.comp.client";

export function WishlistPage({ initial }: { initial: WishlistProduct[] }) {
  const [products, setProducts] = useState(initial);
  const [deletingProduct, setDeletingProduct] = useState<WishlistProduct | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setProducts(await browserApi.wishlist.list({}));
      setMessage(null);
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }, []);

  async function removeProduct() {
    if (!deletingProduct) return;
    setPending(true);
    setMessage(null);
    try {
      await browserApi.wishlist.toggle({ productId: deletingProduct.id });
      setDeletingProduct(null);
      await refresh();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        className="pb-2"
        eyebrow="مدل‌های ذخیره‌شده"
        title="علاقه‌مندی‌ها"
      />

      {message ? <StatusMessage tone="danger">{message}</StatusMessage> : null}

      {products.length > 0 ? (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <li key={String(product.id)} className="flex flex-col gap-2">
              <ProductCard product={product} />
              <Button
                isDisabled={pending}
                onPress={() => setDeletingProduct(product)}
                size="sm"
                variant="danger"
              >
                حذف از علاقه‌مندی‌ها
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<CheckIcon className="size-8" />}
          action={
            <LinkButton href="/shop" size="lg">
              مشاهده محصولات
            </LinkButton>
          }
          description="در صفحهٔ هر محصول، نشان قلب را انتخاب کنید تا به این فهرست اضافه شود."
          title="فهرست علاقه‌مندی‌ها خالی است"
        />
      )}

      <ConfirmActionDialog
        actionLabel="حذف از فهرست"
        description="این محصول از علاقه‌مندی‌های شما حذف می‌شود."
        isOpen={deletingProduct !== null}
        isPending={pending}
        onConfirm={removeProduct}
        onOpenChange={(open) => {
          if (!open) setDeletingProduct(null);
        }}
        title="حذف این محصول؟"
      />
    </div>
  );
}
