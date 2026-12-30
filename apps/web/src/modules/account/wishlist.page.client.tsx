"use client";

import { Button } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { changeWishlist, readableApiError, useWishedProducts } from "@/shared/lib/client";
import {
  EmptyState,
  LinkButton,
  PageHeader,
  ProductCard,
  StatusMessage,
} from "@/shared/ui";

import type { WishlistProduct } from "./profile.types";

import { ConfirmActionDialog } from "./confirm-action-dialog.comp.client";

export function WishlistPage({ initial }: { initial: WishlistProduct[] }) {
  const router = useRouter();
  const wished = useWishedProducts();
  const refreshedFor = useRef<typeof wished>(null);
  // The server knows the cards, and the hearts on the page and in the other tabs decide which of them stay.
  const products = wished ? initial.filter(({ id }) => wished.has(id)) : initial;
  const [deletingProduct, setDeletingProduct] =
    useState<WishlistProduct | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    // Once for each list: a product that the shop no longer sells is on the list but has no card.
    if (!wished || refreshedFor.current === wished) return;
    if ([...wished].every((id) => initial.some((product) => product.id === id))) return;
    refreshedFor.current = wished;
    router.refresh();
  }, [initial, router, wished]);

  async function removeProduct() {
    if (!deletingProduct) return;
    const { id } = deletingProduct;

    setPending(true);
    setMessage(null);
    try {
      // The server sends the visitor of an ended session to the sign-in page.
      if ((await changeWishlist(id, false)) === "signed-out") router.refresh();
      setDeletingProduct(null);
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader className="pb-2" title="علاقه‌مندی‌ها" />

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
