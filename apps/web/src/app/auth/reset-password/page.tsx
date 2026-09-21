import { AuthShell, PasswordResetForm } from "@/modules/auth";

export default function ResetPasswordPage() {
  return (
    <AuthShell description="پس از تأیید شماره موبایل، رمز جدید ذخیره می‌شود." title="تنظیم رمز عبور">
      <PasswordResetForm />
    </AuthShell>
  );
}
