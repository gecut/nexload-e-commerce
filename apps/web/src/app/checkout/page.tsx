import { CheckoutPanel } from "@/modules/checkout/checkout-panel";

export default function CheckoutPage() {
  return (
    <section className="mx-auto max-w-xl space-y-4 rounded-2xl border bg-white p-6">
      <h1 className="text-2xl font-bold">تسویه حساب</h1>
      <p>موجودی، قیمت و تخفیف هنگام ثبت سفارش دوباره در CMS محاسبه می‌شود.</p>
      <CheckoutPanel />
    </section>
  );
}
