import type { LandingData } from "./_types";

import { FaqHub } from "./_faq-hub";

export type FaqSectionProps = {
  faqs: LandingData["faqs"];
  supportEmail?: string | null;
  supportPhone?: string | null;
};

export function FaqSection({
  faqs,
  supportEmail,
  supportPhone,
}: FaqSectionProps) {
  if (faqs.length === 0) return null;

  return (
    <section
      aria-labelledby="faq-heading"
      className="site-container py-14 md:py-18"
      id="faq"
    >
      <FaqHub
        faqs={faqs}
        supportEmail={supportEmail}
        supportPhone={supportPhone}
      />
    </section>
  );
}
