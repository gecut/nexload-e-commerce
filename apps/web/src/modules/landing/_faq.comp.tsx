import type { LandingData } from "./_data.types";

import { FaqHub } from "./_faq-hub.comp.client";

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
      className="site-container py-section"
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
