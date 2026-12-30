"use client";

import { Button } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import {
  EmptyState,
  LinkButton,
  PageHeader,
  ProductCard,
  StatusMessage,
} from "@/shared/ui";

import type { WishlistProduct } from "./profile.types";

import { ConfirmActionDialog } from "./confirm-action-dialog.comp.client";
import { useAccountWishlist } from "./wishlist.feature.client";

export function WishlistPage({ initial }: { initial: WishlistProduct[] }) {
  const { clearNotice, isPending, notice, products, remove } = useAccountWishlist(initial);
  const [deletingProduct, setDeletingProduct] =
    useState<WishlistProduct | null>(null);

  async function removeProduct() {
    if (deletingProduct && (await remove(deletingProduct.id))) setDeletingProduct(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader className="pb-2" title="علاقه‌مندی‌ها" />

      {notice ? <StatusMessage tone={notice.tone}>{notice.text}</StatusMessage> : null}

      {products.length > 0 ? (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <li key={String(product.id)} className="flex flex-col gap-2">
              <ProductCard product={product} />
              <Button
                isPending={isPending}
                onPress={() => {
                  setDeletingProduct(product);
                  clearNotice();
                }}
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
          icon={<CheckCircle className="size-8" />}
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
        error={notice?.tone === "danger" ? notice.text : null}
        isOpen={deletingProduct !== null}
        isPending={isPending}
        onConfirm={removeProduct}
        onOpenChange={(open) => {
          if (!open) setDeletingProduct(null);
        }}
        title="حذف این محصول؟"
      />
    </div>
  );
}
