import { LinkButton } from "./link-button.comp";

export function AccountAccessState({ message }: { message: string | null }) {
  if (!message)
    return (
      <div className="rounded-surface bg-surface-secondary h-72 motion-safe:animate-pulse" />
    );

  return (
    <div className="rounded-surface bg-surface-secondary p-block text-center">
      <h1 className="type-page-title">ورود به حساب لازم است</h1>
      <p className="type-body text-muted mt-3">{message}</p>
      <LinkButton className="mt-6" href="/auth" size="lg">
        ورود یا ثبت‌نام
      </LinkButton>
    </div>
  );
}
