"use client";

import { Alert, Button, Card } from "@heroui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney, formatNumber } from "@/shared/lib/format";

import { AccountAsyncState, AccountPageHeader, AccountSurface } from "./_account-ui";
import { ProfileNameForm } from "./_profile-name-form";

type Overview = {
  addressCount: number;
  latestOrder: Awaited<ReturnType<typeof api.orders.list>>["items"][number] | null;
  unreadCount: number;
  user: Awaited<ReturnType<typeof api.auth.me>>;
  wishlistCount: number;
};

export function ProfileOverview() {
  const router = useRouter();
  const [data, setData] = useState<Overview | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void Promise.all([
      api.auth.me({}),
      api.customers.listAddresses({}),
      api.orders.list({ page: 1, pageSize: 1 }),
      api.wishlist.list({}),
      api.notifications.unreadCount({}),
    ])
      .then(([user, addresses, orders, wishlist, unread]) => {
        if (!active) return;
        if (user.requiresProfileCompletion) {
          router.replace("/auth/complete-profile");

          return;
        }
        setData({
          addressCount: addresses.length,
          latestOrder: orders.items[0] ?? null,
          unreadCount: unread.count,
          user,
          wishlistCount: wishlist.length,
        });
      })
      .catch((error) => {
        if (active) setMessage(readableApiError(error));
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function signOut() {
    await api.auth.signOut({}).catch(() => undefined);
    router.push("/");
    router.refresh();
  }

  if (!data) return <AccountAsyncState message={message} />;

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

      {message ? (
        <Alert status="danger">
          <Alert.Content>
            <Alert.Description>{message}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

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
              className="block rounded-lg bg-accent px-4 py-3 text-center text-sm font-bold text-accent-foreground transition-opacity hover:opacity-90"
              href="/shop"
            >
              ادامه خرید
            </Link>
            <Link
              className="block rounded-lg border border-border px-4 py-3 text-center text-sm font-bold text-foreground transition-colors hover:border-foreground"
              href="/cart"
            >
              مشاهده سبد خرید
            </Link>
            <Link
              className="block rounded-lg border border-border px-4 py-3 text-center text-sm font-bold text-foreground transition-colors hover:border-foreground"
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
                setData((previous) =>
                  previous ? { ...previous, user: { ...previous.user, displayName: fullName } } : previous,
                )
              }
            />
          </Card.Content>
        </AccountSurface>

        <AccountSurface>
          <Card.Header>
            <Card.Title>علاقه‌مندی‌ها</Card.Title>
          </Card.Header>
          <Card.Content className="space-y-4">
            <p className="text-sm leading-7 text-muted">
              {data.wishlistCount > 0
                ? `${formatNumber(data.wishlistCount)} محصول در فهرست شما ذخیره شده است.`
                : "هنوز محصولی به علاقه‌مندی‌ها اضافه نکرده‌اید."}
            </p>
            <Link
              className="inline-flex text-sm font-bold text-accent transition-colors hover:underline"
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
    <Link className="block transition-transform hover:-translate-y-0.5" href={href}>
      <Card className="h-full">
        <Card.Header className="pb-1">
          <Card.Description>{label}</Card.Description>
          <Card.Title className="mt-1 text-xl font-bold">{value}</Card.Title>
        </Card.Header>
      </Card>
    </Link>
  );
}
