"use client";

import type { ReactNode } from "react";

import { Button, Card } from "@heroui/react";
import { ORPCError } from "@orpc/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { announceSignedOut, formatMobile, formatNumber } from "@/shared/lib";
import { browserApi } from "@/shared/lib/client";
import { LinkButton, Ltr, Money, PageHeader, StatusMessage } from "@/shared/ui";

import type { ProfileOverviewData } from "./profile.types";

import { ProfileNameForm } from "./_profile-name-form.comp.client";
import { AccountSecuritySection } from "./_security-section.comp.client";
import { AccountSurface } from "./surface.comp";

export function ProfileOverview({ initial }: { initial: ProfileOverviewData }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [isSigningOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<null | string>(null);

  const updateUser = (change: Partial<ProfileOverviewData["user"]>) =>
    setData((previous) => ({
      ...previous,
      user: { ...previous.user, ...change },
    }));

  async function signOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await browserApi.auth.signOut({});
    } catch (error) {
      // A session that had ended before is no failure. After any other error the cookie may still work, and the visitor must know.
      if (!(error instanceof ORPCError && error.code === "UNAUTHORIZED")) {
        setSignOutError("خروج انجام نشد و ممکن است هنوز در حساب خود باشید. دوباره تلاش کنید.");

        return;
      }
    } finally {
      setSigningOut(false);
    }
    // The storefront layout stays mounted across this navigation: the cart, the header and the server tree follow this event.
    announceSignedOut();
    router.push("/");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button isPending={isSigningOut} onPress={() => void signOut()} size="sm" variant="secondary">
            خروج از حساب
          </Button>
        }
        className="pb-2"
        description={<Ltr>{formatMobile(data.user.phone)}</Ltr>}
        title={data.user.displayName ?? "حساب من"}
      />

      {signOutError ? <StatusMessage tone="danger">{signOutError}</StatusMessage> : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          href="/profile/orders"
          isFeatured
          label="آخرین سفارش"
          value={
            data.latestOrder ? (
              <Money amount={data.latestOrder.finalAmount} />
            ) : (
              "بدون سفارش"
            )
          }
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
            <LinkButton className="w-full" href="/shop" size="lg">
              ادامه خرید
            </LinkButton>
            <LinkButton
              className="w-full"
              href="/cart"
              size="lg"
              variant="secondary"
            >
              مشاهده سبد خرید
            </LinkButton>
            <LinkButton
              className="w-full"
              href="/checkout"
              size="lg"
              variant="secondary"
            >
              رفتن به تسویه حساب
            </LinkButton>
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
              className="min-h-control-sm type-body text-accent inline-flex items-center font-semibold transition-colors hover:underline"
              href="/profile/wish-list"
            >
              مشاهده فهرست علاقه‌مندی‌ها
            </Link>
          </Card.Content>
        </AccountSurface>

        <AccountSurface className="form-card md:col-span-2">
          <Card.Header>
            <Card.Title>ویرایش نام</Card.Title>
          </Card.Header>
          <Card.Content>
            <ProfileNameForm
              currentName={data.user.displayName ?? null}
              onUpdated={(fullName) => updateUser({ displayName: fullName })}
            />
          </Card.Content>
        </AccountSurface>
      </div>

      <AccountSecuritySection
        hasPassword={data.user.hasPassword}
        onPasswordSet={() => updateUser({ hasPassword: true })}
        onPhoneChanged={(phone) => updateUser({ phone })}
        phone={data.user.phone}
      />
    </div>
  );
}

type SummaryCardProps = {
  href: string;
  /** The page's one emphasised figure takes the accent fill; the rest stay soft. */
  isFeatured?: boolean;
  label: string;
  value: ReactNode;
};

function SummaryCard({
  href,
  isFeatured = false,
  label,
  value,
}: SummaryCardProps) {
  return (
    <Link
      className={`rounded-card duration-fast ease-standard grid h-full content-between gap-3 p-5 transition-colors ${
        isFeatured
          ? "bg-accent text-accent-foreground focus-on-accent pointer-fine:hover:bg-accent/90"
          : "bg-surface-secondary pointer-fine:hover:bg-surface-tertiary"
      }`}
      href={href}
    >
      <span
        className={`type-caption font-semibold ${isFeatured ? "" : "text-muted"}`}
      >
        {label}
      </span>
      <span className="type-section-title">{value}</span>
    </Link>
  );
}
