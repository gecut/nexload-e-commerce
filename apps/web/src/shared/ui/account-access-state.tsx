import Link from "next/link";

export function AccountAccessState({ message }: { message: string | null }) {
  if (!message) return <div className="h-72 animate-pulse rounded-3xl bg-surface-secondary" />;

  return (
    <div className="rounded-3xl border bg-surface p-8 text-center shadow-surface">
      <h1 className="type-page-title">ورود به حساب لازم است</h1>
      <p className="mt-3 type-body text-muted">{message}</p>
      <Link className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-accent-foreground" href="/auth">
        ورود یا ثبت‌نام
      </Link>
    </div>
  );
}
