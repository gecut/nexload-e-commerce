"use client";

import { Button, Card } from "@heroui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "@/shared/lib/api.client";
import { formatMoney, formatNumber } from "@/shared/lib/format";
import { announceSignedOut } from "@/shared/lib/signed-out";

import type { Overview } from "./_profile-types";

import { AccountPageHeader, AccountSurface } from "./_account-ui";
import { ProfileNameForm } from "./_profile-name-form";

export function ProfileOverview({ initial }: { initial: Overview }) {
  const router = useRouter();
  const [data, setData] = useState(initial);

  async function signOut() {
    await api.auth.signOut({}).catch(() => undefined);
    // The storefront layout stays mounted across this navigation, so the cart and header must drop member data now.
    announceSignedOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <AccountPageHeader
        action={
          <Button onPress={() => void signOut()} size="sm" variant="secondary">
            خروج از حساب
          </Button>
        }
        description={data.user.phone}
        eyebrow="خوش آمدید"
        title={data.user.displayName ?? "حساب من"}
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          href="/profile/orders"
          label="آخرین سفارش"
          value={data.latestOrder ? formatMoney(data.latestOrder.finalAmount) : "بدون سفارش"}
        />
        <SummaryCard
          href="/profile/addresses"
          label="نشانی‌های ذخیره‌شده"
          value={`${formatNumber(data.addressCount)} نشانی`}
        />
        <SummaryCard
          href="/profile/notifications"
          label="اعلان‌های خوانده‌نشده"
          value={`${formatNumber(data.unreadCount)} اعلان`}
        />
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <AccountSurface>
          <Card.Header>
            <Card.Title>دسترسی سریع</Card.Title>
          </Card.Header>
          <Card.Content className="space-y-3">
            <Link
              className="block rounded-control bg-accent px-4 py-3 text-center type-body font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              href="/shop"
            >
              ادامه خرید
            </Link>
            <Link
              className="block rounded-control border border-border px-4 py-3 text-center type-body font-semibold text-foreground transition-colors hover:border-foreground"
              href="/cart"
            >
              مشاهده سبد خرید
            </Link>
            <Link
              className="block rounded-control border border-border px-4 py-3 text-center type-body font-semibold text-foreground transition-colors hover:border-foreground"
              href="/checkout"
            >
              رفتن به تسویه حساب
            </Link>
          </Card.Content>
        </AccountSurface>

        <AccountSurface className="md:col-span-2">
          <Card.Header>
            <Card.Title>ویرایش نام</Card.Title>
          </Card.Header>
          <Card.Content>
            <ProfileNameForm
              currentName={data.user.displayName ?? null}
              onUpdated={(fullName) =>
                setData((previous) => ({ ...previous, user: { ...previous.user, displayName: fullName } }))
              }
            />
          </Card.Content>
        </AccountSurface>

        <AccountSurface>
          <Card.Header>
            <Card.Title>علاقه‌مندی‌ها</Card.Title>
          </Card.Header>
          <Card.Content className="space-y-4">
            <p className="type-body text-muted">
              {data.wishlistCount > 0
                ? `${formatNumber(data.wishlistCount)} محصول در فهرست شما ذخیره شده است.`
                : "هنوز محصولی به علاقه‌مندی‌ها اضافه نکرده‌اید."}
            </p>
            <Link
              className="inline-flex type-body font-semibold text-accent transition-colors hover:underline"
              href="/profile/wish-list"
            >
              مشاهده فهرست علاقه‌مندی‌ها
            </Link>
          </Card.Content>
        </AccountSurface>
      </div>
    </div>
  );
}

function SummaryCard({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <Link className="block transition-transform motion-safe:hover:-translate-y-0.5" href={href}>
      <Card className="h-full">
        <Card.Header className="pb-1">
          <Card.Description>{label}</Card.Description>
          <Card.Title className="mt-1 type-section-title">{value}</Card.Title>
        </Card.Header>
      </Card>
    </Link>
  );
}
