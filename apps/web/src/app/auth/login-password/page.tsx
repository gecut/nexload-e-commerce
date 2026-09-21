import { AuthShell, LoginPasswordForm } from "@/modules/auth";

export default function LoginPasswordPage() {
  return (
    <AuthShell description="شماره موبایل و رمز عبور حساب خود را وارد کنید." title="ورود با رمز عبور">
      <LoginPasswordForm />
    </AuthShell>
  );
}
