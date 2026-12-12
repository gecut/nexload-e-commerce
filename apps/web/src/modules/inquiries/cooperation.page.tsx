import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { PageHeader, SectionHeader } from "@/shared/ui";

import { SupplierForm } from "./supplier-form.comp.client";

export function CooperationPage() {
  return (
    <div className="space-y-block pb-section pt-header-clear">
      <PageHeader
        className="site-container"
        description="اطلاعات مجموعه، گروه محصولات و ظرفیت تقریبی خود را ثبت کنید. هر درخواست مستقل بررسی می‌شود و ثبت آن به‌معنای تأیید همکاری نیست."
        title="محصول باکیفیت دارید؟ درباره همکاری گفت‌وگو کنیم."
      />
      <div className="site-container gap-block grid items-start lg:grid-cols-[.65fr_1.35fr]">
        <aside className="rounded-surface bg-surface-secondary p-6 lg:sticky lg:top-header-sticky">
          <h2 className="type-section-title">پیش از ارسال</h2>
          <ul className="type-body text-muted mt-5 grid gap-4">
            {[
              "اطلاعات تماس معتبر وارد کنید.",
              "گروه محصولات و ظرفیت را روشن توضیح دهید.",
              "در صورت وجود، نشانی وب‌سایت یا کاتالوگ را درج کنید.",
              "پاسخ پس از بررسی داخلی اعلام می‌شود.",
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <CheckCircle className="text-accent mt-1 size-5 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </aside>
        <div>
          <SectionHeader className="mb-5" title="فرم درخواست همکاری" />
          <SupplierForm />
        </div>
      </div>
    </div>
  );
}
