"use client";

export function Submitted({ onBack }: { onBack: () => void }) {
  return (
    <section className="border-success/30 bg-surface mx-auto max-w-2xl rounded-3xl border p-8 text-center shadow-sm md:p-14">
      <div className="bg-success/15 text-success-soft-foreground mx-auto grid size-16 place-items-center rounded-full text-3xl">
        ✓
      </div>
      <p className="text-success-soft-foreground mt-6 text-sm font-black">
        درخواست نمایشی ثبت شد
      </p>
      <h2 className="mt-2 text-3xl font-black">قدم بعدی با تیم تولید است</h2>
      <p className="text-muted mx-auto mt-5 max-w-lg text-sm leading-8">
        در فرایند واقعی، کارشناسان امکان‌سنجی را بررسی می‌کنند، طرح و پیش‌فاکتور
        را برای تأیید شما می‌فرستند و پس از تأیید، پرداخت پیش‌پرداخت انجام
        می‌شود. سپس تولید، تسویهٔ باقی‌مانده و ارسال طبق شرایط تأییدشده انجام
        خواهد شد.
      </p>
      <button
        className="border-border mt-8 min-h-12 rounded-xl border px-6 font-black"
        onClick={onBack}
        type="button"
      >
        بازگشت به بازبینی
      </button>
    </section>
  );
}
