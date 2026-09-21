import { CmsRichText } from "@/shared/ui/cms-rich-text";

import type { LandingData } from "./_types";

type FaqSectionProps = { faqs: LandingData["faqs"] };

export function FaqSection({ faqs }: FaqSectionProps) {
  if (faqs.length === 0) return null;

  return (
    <section className="site-container mb-12" id="faq">
      <h2 className="text-3xl font-black md:text-5xl">پرسش‌های متداول</h2>
      <div className="mt-9 grid gap-3">
        {faqs.slice(0, 8).map((faq, index) => (
          <details
            key={String(faq.id)}
            className="group bg-background open:shadow-surface rounded-2xl border px-5 md:px-7"
            open={index === 0}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-black md:text-lg">
              <span>{faq.question}</span>
              <span className="text-accent grid size-9 shrink-0 place-items-center rounded-full border transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <div className="rich-text border-t pt-3 pb-6 text-sm">
              <CmsRichText data={faq.answer} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
