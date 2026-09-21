import { AuthShell, LoginOtpForm } from "@/modules/auth";

export default function LoginOtpPage() {
  return (
    <AuthShell description="کد شش‌رقمی ورود به شماره شما ارسال می‌شود." title="ورود با کد یک‌بارمصرف">
      <LoginOtpForm />
    </AuthShell>
  );
}
