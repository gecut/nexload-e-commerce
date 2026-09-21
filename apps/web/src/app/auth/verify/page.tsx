import { AuthShell, OtpVerificationForm } from "@/modules/auth";

export default function VerifyPage() {
  return (
    <AuthShell description="کد ارسال‌شده به شماره شما را وارد کنید." title="تأیید کد">
      <OtpVerificationForm />
    </AuthShell>
  );
}
