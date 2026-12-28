import { Card } from "@heroui/react";
import Link from "next/link";
import { match } from "ts-pattern";

import { AccountStatusChip, AccountSurface } from "@/modules/account";
import { formatNumber } from "@/shared/lib";
import { CodeText, Money } from "@/shared/ui";

import type { OrderDetail } from "./_api.types";

type OrderItem = OrderDetail["items"][number];

/** Why the unit price was below the normal one, or null when it was the normal one. */
function priceNote(
  source: OrderItem["pricingSnapshot"]["source"],
): null | string {
  return match(source)
    .with("base", () => null)
    .with("sale", () => "قیمت حراج")
    .with("tier", () => "قیمت تعدادی اعمال شده")
    .exhaustive();
}

/** The lines of an order with the names and the prices it recorded. */
export function OrderItems({ items }: { items: OrderItem[] }) {
  return (
    <section>
      <h2 className="type-section-title">اقلام سفارش</h2>
      <ul className="mt-4 grid gap-3">
        {items.map((item) => {
          const note = priceNote(item.pricingSnapshot.source);

          return (
            <li key={String(item.id)}>
              <AccountSurface>
                <Card.Content className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <div className="min-w-0">
                    <Link
                      className="hover:text-accent min-h-control-sm inline-flex items-center font-semibold"
                      href={`/shop/${item.productSnapshot.slug}`}
                    >
                      {item.productSnapshot.title}
                    </Link>
                    <p className="type-caption text-muted mt-1">
                      {item.productSnapshot.variantTitle} ·{" "}
                      <CodeText>{item.productSnapshot.sku}</CodeText>
                    </p>
                  </div>
                  <div className="sm:text-end">
                    <p className="font-semibold">
                      <Money amount={item.lineTotal} />
                    </p>
                    <p className="type-caption text-muted mt-1">
                      {formatNumber(item.quantity)} عدد، هر عدد{" "}
                      <Money amount={item.unitPrice} />
                    </p>
                  </div>
                  {note ? (
                    <AccountStatusChip status="success">
                      {note}
                    </AccountStatusChip>
                  ) : null}
                </Card.Content>
              </AccountSurface>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
