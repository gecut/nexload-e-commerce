import { AuthChoice, AuthShell } from "@/modules/auth";

export default function AuthenticationPage() {
  return (
    <AuthShell
      description="با شماره موبایل وارد شوید. اگر حسابی ندارید، ورود با کد یک‌بارمصرف حساب شما را می‌سازد."
      title="ورود یا ثبت‌نام"
    >
      <AuthChoice />
    </AuthShell>
  );
}
