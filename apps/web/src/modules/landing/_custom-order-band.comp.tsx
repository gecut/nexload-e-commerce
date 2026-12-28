import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";

import { formatNumber, siteAssets } from "@/shared/lib";
import { LinkButton, StaticImage } from "@/shared/ui";

type CustomOrderStep = { detail: string; title: string };

// The wizard's three choosing steps, in its own order (custom-orders, step list); payment, the fourth, needs no pitch.
const customOrderSteps: readonly CustomOrderStep[] = [
  { detail: "حداقل تعداد هر مدل کنارش نوشته شده است.", title: "مدل، پارچه و تعداد" },
  { detail: "چند رنگ و چند سایز در یک سفارش.", title: "رنگ و سایز" },
  { detail: "چاپ یا گلدوزی روی یک یا چند جای کلاه؛ یا بدون طرح.", title: "طرح شما" },
];

/**
 * The home-page call-to-action for the custom-order wizard: a light grey panel right after the
 * blue featured-products band, where a visitor who found nothing ready-made thinks of making one,
 * and away from the blue footer it used to merge with. Copy and the wizard's steps on the start
 * side, the real hat cutouts on the end side (on top below lg); one accent action. Flat: colour
 * and space only, and still.
 */
export function CustomOrderBand() {
  return (
    <section
      aria-labelledby="custom-order-heading"
      className="site-container py-section scroll-mt-header"
      id="custom-order"
    >
      <div className="bg-surface-secondary/60 rounded-surface gap-block flex flex-col-reverse overflow-hidden p-6 sm:p-8 lg:flex-row lg:items-center lg:p-12">
        <div className="min-w-0 flex-1">
          <h2 className="type-section-title font-semibold text-balance" id="custom-order-heading">
            کلاه با طرح خودتان می‌خواهید؟
          </h2>
          <p className="type-body mt-3 max-w-xl text-pretty">
            برای تیم، رویداد یا برندتان کلاه بسازید؛ برآورد قیمت با هر انتخاب همان لحظه به‌روز
            می‌شود.
          </p>

          <ol className="mt-block grid gap-5 sm:grid-cols-3">
            {customOrderSteps.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="bg-accent text-accent-foreground type-label grid size-6 shrink-0 place-items-center rounded-full font-semibold"
                >
                  {formatNumber(index + 1)}
                </span>
                <div className="min-w-0">
                  <p className="type-body font-semibold">{step.title}</p>
                  <p className="type-caption text-muted mt-1">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <LinkButton className="mt-block w-full sm:w-auto" href="/custom-order" size="lg">
            شروع سفارش اختصاصی
            <ArrowLeft aria-hidden="true" className="size-6" />
          </LinkButton>
        </div>

        {/* Artwork, not content: the two real cutouts, overlapping with opposite tilts; from lg they sit on the panel floor. */}
        <div aria-hidden="true" className="flex shrink-0 items-end select-none lg:-mb-12 lg:self-end">
          <StaticImage
            alt=""
            className="h-auto w-36 -rotate-12 sm:w-44 lg:w-60"
            height={540}
            sizes="(min-width: 1024px) 240px, (min-width: 640px) 176px, 144px"
            src={siteAssets.grayHat}
            width={540}
          />
          <StaticImage
            alt=""
            className="-ms-8 h-auto w-24 rotate-12 sm:w-32 lg:-ms-12 lg:w-40"
            height={540}
            sizes="(min-width: 1024px) 160px, (min-width: 640px) 128px, 96px"
            src={siteAssets.orangeHat}
            width={540}
          />
        </div>
      </div>
    </section>
  );
}
