import Link from "next/link";

type AuthChoiceProps = {
  href: string
  label: string
  primary?: boolean
};

const choices: AuthChoiceProps[] = [
  { href: "/auth/login-otp", label: "ورود با کد یک‌بارمصرف", primary: true },
  { href: "/auth/login-password", label: "ورود با رمز عبور" },
  { href: "/auth/reset-password", label: "فراموشی یا تنظیم رمز عبور" },
];

export function AuthChoice() {
  return (
    <div className="grid gap-3">
      {choices.map((choice) => <AuthChoiceLink key={choice.href} {...choice} />)}
      <p className="pt-2 text-center text-xs leading-6 text-muted">
        با ادامه، فقط اطلاعات لازم برای حساب و سفارش‌ها نگهداری می‌شود.
      </p>
    </div>
  );
}

function AuthChoiceLink({ href, label, primary = false }: AuthChoiceProps) {
  const style = primary
    ? "border-accent bg-accent text-accent-foreground hover:bg-accent/90"
    : "border-border bg-surface text-surface-foreground hover:border-accent hover:text-accent";

  return (
    <Link className={`flex min-h-12 items-center justify-center rounded-field border px-4 text-sm font-black transition-colors ${style}`} href={href}>
      {label}
    </Link>
  );
}
