import { HatScrollSequence } from "./_hat-scroll-sequence";

export function QualitySection() {
  return (
    <section className="bg-surface mb-28 py-20">
      <div className="site-container flex flex-col gap-8 items-center md:flex-row">
        <div className="flex-1 max-w-md">
          <HatScrollSequence />
        </div>

        <div className="flex-1">
          <h2 className="text-3xl leading-relaxed font-black text-balance md:text-5xl">
            جزئیاتی که کیفیت را می‌سازند
          </h2>
          <p className="text-foreground/62 mt-5 text-sm leading-8 md:text-base">
            انتخاب متریال، الگوی دقیق، دوخت تمیز و پرداخت جزئیات داخلی کنار هم
            محصولی می‌سازند که بهتر می‌ایستد و ماندگارتر است. تصاویر را با حرکت
            صفحه دنبال کنید.
          </p>
          <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            {[
              "ساختار دقیق",
              "متریال مناسب",
              "دوخت حرفه‌ای",
              "جزئیات داخلی",
            ].map((item) => (
              <li
                key={item}
                className="border-accent/20 bg-accent/5 text-accent rounded-full border px-3 py-2 text-center text-xs font-black"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
