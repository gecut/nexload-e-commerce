"use client";

import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { Lock } from "@solar-icons/react-perf/category/security/Linear";
import { useState } from "react";

import { formatMobile } from "@/shared/lib";
import { Ltr, SectionHeader } from "@/shared/ui";

import type { IdentityCode } from "./_identity-code.feature.client";

import { PasswordChangeForm } from "./_password-change-form.comp.client";
import { PhoneChangeForm } from "./_phone-change-form.comp.client";
import { SecurityCard } from "./_security-card.comp.client";
import { useAccountPasswordChange } from "./password-change.feature.client";
import { useAccountPhoneChange } from "./phone-change.feature.client";
import { useAccountSecurity } from "./security.feature.client";

type OpenChangeProps = {
  hasPassword: boolean;
  identity: IdentityCode;
  onCancel: () => void;
  phone: string;
};

function OpenPhoneChange({
  hasPassword,
  identity,
  onCancel,
  onChanged,
  phone,
}: OpenChangeProps & { onChanged: (phone: string) => void }) {
  const change = useAccountPhoneChange({
    currentPhone: phone,
    hasPassword,
    identity,
    onChanged,
  });

  return (
    <PhoneChangeForm
      change={change}
      currentPhone={phone}
      identitySecondsLeft={identity.secondsLeft}
      onCancel={onCancel}
    />
  );
}

function OpenPasswordChange({
  hasPassword,
  identity,
  onCancel,
  onChanged,
  phone,
}: OpenChangeProps & { onChanged: () => void }) {
  const change = useAccountPasswordChange({ hasPassword, identity, onChanged });

  return (
    <PasswordChangeForm
      change={change}
      currentPhone={phone}
      hasPassword={hasPassword}
      identitySecondsLeft={identity.secondsLeft}
      onCancel={onCancel}
    />
  );
}

type SecurityDetail = "password" | "phone";

export type AccountSecuritySectionProps = {
  hasPassword: boolean;
  onPasswordSet: () => void;
  onPhoneChanged: (phone: string) => void;
  phone: string;
};

/** The phone and the password of the account. One card is open at a time, so one code to the current number serves both. */
export function AccountSecuritySection({
  hasPassword,
  onPasswordSet,
  onPhoneChanged,
  phone,
}: AccountSecuritySectionProps) {
  const { clearResults, identity, passwordChanged, phoneChanged, results } = useAccountSecurity({ onPasswordSet, onPhoneChanged });
  const [open, setOpen] = useState<null | SecurityDetail>(null);

  function openCard(detail: SecurityDetail) {
    clearResults();
    setOpen(detail);
  }

  const shared = {
    hasPassword,
    identity,
    onCancel: () => setOpen(null),
    phone,
  };

  return (
    <section aria-labelledby="account-security" className="grid gap-4">
      <SectionHeader
        description="با هر تغییر، از دستگاه‌های دیگر خارج می‌شوید و در همین دستگاه می‌مانید. خبر تغییر را هم پیامک می‌کنیم؛ برای تغییر شماره، به شماره قبلی."
        id="account-security"
        title="ورود و امنیت"
      />
      <div className="grid items-start gap-6 md:grid-cols-2">
        <SecurityCard
          actionLabel="تغییر شماره"
          description={<Ltr>{formatMobile(phone)}</Ltr>}
          icon={<Phone className="size-5" />}
          onOpen={() => openCard("phone")}
          successText={results.phone}
          title="شماره موبایل"
        >
          {open === "phone" ? (
            <OpenPhoneChange
              {...shared}
              onChanged={(next) => {
                setOpen(null);
                phoneChanged(next);
              }}
            />
          ) : null}
        </SecurityCard>
        <SecurityCard
          actionLabel={hasPassword ? "تغییر رمز" : "تعیین رمز"}
          description={
            hasPassword
              ? "با رمز یا با کد پیامکی وارد می‌شوید."
              : "هنوز رمز ندارید و با کد پیامکی وارد می‌شوید."
          }
          icon={<Lock className="size-5" />}
          onOpen={() => openCard("password")}
          successText={results.password}
          title="رمز عبور"
        >
          {open === "password" ? (
            <OpenPasswordChange
              {...shared}
              onChanged={() => {
                setOpen(null);
                passwordChanged();
              }}
            />
          ) : null}
        </SecurityCard>
      </div>
    </section>
  );
}
