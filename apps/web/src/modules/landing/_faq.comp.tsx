import { channelsWithIcons, type ContactChannel } from "@/modules/contact-channels";

import type { LandingData } from "./_data.types";

import { FaqHub } from "./_faq-hub.comp.client";

export type FaqSectionProps = {
  faqs: LandingData["faqs"];
  supportChannel?: ContactChannel | null;
};

export function FaqSection({ faqs, supportChannel }: FaqSectionProps) {
  if (faqs.length === 0) return null;
  const [channel = null] = channelsWithIcons(supportChannel ? [supportChannel] : []);

  return (
    <section
      aria-labelledby="faq-heading"
      className="site-container py-section scroll-mt-header"
      id="faq"
    >
      <FaqHub faqs={faqs} supportChannel={channel} />
    </section>
  );
}
