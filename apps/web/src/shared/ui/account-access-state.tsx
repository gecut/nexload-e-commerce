import Link from "next/link";

export function AccountAccessState({ message }: { message: string | null }) {
  if (!message) return <div className="h-72 motion-safe:animate-pulse rounded-surface bg-surface-secondary" />;

  return (
    <div className="rounded-surface border bg-surface p-block text-center shadow-surface">
      <h1 className="type-page-title">ورود به حساب لازم است</h1>
      <p className="mt-3 type-body text-muted">{message}</p>
      <Link className="mt-6 inline-flex min-h-12 items-center rounded-control bg-accent px-6 font-semibold text-accent-foreground" href="/auth">
        ورود یا ثبت‌نام
      </Link>
    </div>
  );
}
