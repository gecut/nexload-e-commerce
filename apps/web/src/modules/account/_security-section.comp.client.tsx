"use client";

import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { Lock } from "@solar-icons/react-perf/category/security/Linear";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { announceSignedIn, formatMobile } from "@/shared/lib";
import { Ltr, SectionHeader } from "@/shared/ui";

import type { IdentityCode } from "./_identity-code.hook.client";

import { useIdentityCode } from "./_identity-code.hook.client";
import { PasswordChangeForm } from "./_password-change-form.comp.client";
import { usePasswordChange } from "./_password-change.hook.client";
import { PhoneChangeForm } from "./_phone-change-form.comp.client";
import { usePhoneChange } from "./_phone-change.hook.client";
import { SecurityCard } from "./_security-card.comp.client";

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
  const change = usePhoneChange({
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
  const change = usePasswordChange({ hasPassword, identity, onChanged });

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
  const router = useRouter();
  const identity = useIdentityCode();
  const [open, setOpen] = useState<null | SecurityDetail>(null);
  const [changed, setChanged] = useState<null | {
    detail: SecurityDetail;
    text: string;
  }>(null);

  function openCard(detail: SecurityDetail) {
    setChanged(null);
    setOpen(detail);
  }

  function finish(detail: SecurityDetail, text: string) {
    setOpen(null);
    setChanged({ detail, text });
    // The session goes on with a new cookie: the header and the other member data load again with it.
    announceSignedIn();
    router.refresh();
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
          successText={changed?.detail === "phone" ? changed.text : null}
          title="شماره موبایل"
        >
          {open === "phone" ? (
            <OpenPhoneChange
              {...shared}
              onChanged={(next) => {
                // A code that is still unused went to the old number and proves nothing for the new one.
                identity.forget();
                onPhoneChanged(next);
                finish(
                  "phone",
                  "شماره شما عوض شد. از این به بعد با شماره تازه وارد شوید.",
                );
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
          successText={changed?.detail === "password" ? changed.text : null}
          title="رمز عبور"
        >
          {open === "password" ? (
            <OpenPasswordChange
              {...shared}
              onChanged={() => {
                onPasswordSet();
                finish("password", "رمز تازه ذخیره شد.");
              }}
            />
          ) : null}
        </SecurityCard>
      </div>
    </section>
  );
}
