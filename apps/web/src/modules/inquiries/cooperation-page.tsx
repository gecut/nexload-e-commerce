import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { SupplierForm } from "./supplier-form";



export function CooperationPage() {
  return (
    <div className="bg-background-secondary pb-20 pt-28 md:pt-32">
      <header className="site-container rounded-3xl bg-surface px-6 py-12 text-surface-foreground md:px-12 md:py-16"><span className="text-sm font-black text-accent">همکاری با تأمین‌کنندگان</span><h1 className="mt-3 max-w-4xl text-3xl font-black leading-[1.55] text-balance md:text-6xl">محصول باکیفیت دارید؟ درباره همکاری گفت‌وگو کنیم.</h1><p className="mt-5 max-w-2xl text-sm leading-8 text-muted md:text-base">اطلاعات مجموعه، گروه محصولات و ظرفیت تقریبی خود را ثبت کنید. هر درخواست مستقل بررسی می‌شود و ثبت آن به‌معنای تأیید همکاری نیست.</p></header>
      <div className="site-container mt-10 grid items-start gap-8 lg:grid-cols-[.65fr_1.35fr]">
        <aside className="rounded-3xl border bg-background p-6 lg:sticky lg:top-28"><h2 className="text-xl font-black">پیش از ارسال</h2><ul className="mt-5 grid gap-4 text-sm leading-7 text-foreground/62">{["اطلاعات تماس معتبر وارد کنید.", "گروه محصولات و ظرفیت را روشن توضیح دهید.", "در صورت وجود، نشانی وب‌سایت یا کاتالوگ را درج کنید.", "پاسخ پس از بررسی داخلی اعلام می‌شود."].map((item) => <li key={item} className="flex gap-3"><CheckIcon className="mt-1 size-5 shrink-0 text-accent" />{item}</li>)}</ul></aside>
        <div><h2 className="mb-5 text-2xl font-black">فرم درخواست همکاری</h2><SupplierForm /></div>
      </div>
    </div>
  );
}
