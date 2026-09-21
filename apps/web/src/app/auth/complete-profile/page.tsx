import { AuthShell, CompleteProfileForm } from "@/modules/auth";

export default function CompleteProfilePage() {
  return (
    <AuthShell description="برای نمایش درست سفارش‌ها، نام خود را تکمیل کنید." title="تکمیل حساب">
      <CompleteProfileForm />
    </AuthShell>
  );
}
