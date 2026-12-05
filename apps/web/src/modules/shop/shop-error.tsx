"use client";

import { RouteError } from "@/shared/ui/route-error";

type ShopErrorProps = { error: Error & { digest?: string }; retry(): void };

/** The shop route error: the shared route error view with the shop title. */
export function ShopError({ error, retry }: ShopErrorProps) {
  return <RouteError error={error} retry={retry} title="فروشگاه بارگذاری نشد" />;
}
