import { AuthForm } from "@/modules/auth/auth-form";

export default function AuthPage() {
  return (
    <section className="mx-auto max-w-md space-y-5 rounded-2xl border bg-white p-6">
      <h1 className="text-2xl font-bold">ورود با شماره موبایل</h1>
      <p className="text-sm text-zinc-600">کد یک‌بارمصرف از مسیر امن API ارسال می‌شود.</p>
      <AuthForm />
    </section>
  );
}
