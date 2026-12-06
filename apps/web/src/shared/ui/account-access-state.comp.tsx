import { LinkButton } from "./link-button.comp";

export function AccountAccessState({ message }: { message: string | null }) {
  if (!message) return <div className="h-72 motion-safe:animate-pulse rounded-surface bg-surface-secondary" />;

  return (
    <div className="rounded-surface border bg-surface p-block text-center shadow-surface">
      <h1 className="type-page-title">ورود به حساب لازم است</h1>
      <p className="mt-3 type-body text-muted">{message}</p>
      <LinkButton className="mt-6" href="/auth" size="lg">
        ورود یا ثبت‌نام
      </LinkButton>
    </div>
  );
}
