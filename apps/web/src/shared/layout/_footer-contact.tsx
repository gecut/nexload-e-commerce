import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Letter as MailIcon } from "@solar-icons/react-perf/category/messages/Linear";

import { Ltr } from "@/shared/ui/ltr";

export type FooterContactProps = {
  supportEmail: string | null;
  supportPhone: string | null;
};

/** The store phone and email links under the footer description. */
export function FooterContact({ supportEmail, supportPhone }: FooterContactProps) {
  return (
    <div className="type-body mt-7 grid gap-3">
      {supportPhone ? (
        <a
          className="min-h-control-sm inline-flex w-fit items-center gap-2 font-semibold"
          dir="ltr"
          href={`tel:${supportPhone}`}
        >
          <PhoneIcon className="size-5" />
          <Ltr>{supportPhone}</Ltr>
        </a>
      ) : null}
      {supportEmail ? (
        <a
          className="min-h-control-sm inline-flex w-fit items-center gap-2 font-semibold"
          dir="ltr"
          href={`mailto:${supportEmail}`}
        >
          <MailIcon className="size-5" />
          {supportEmail}
        </a>
      ) : null}
    </div>
  );
}
