import { cn } from "@heroui/styles";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { match } from "ts-pattern";

import { LinkButton } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { BannerPhoto } from "./_banner-photo.comp.client";

export type BannerSectionProps = {
  image: LandingData["home"]["bannerImage"];
  variant: Extract<HomeSection, { key: "banner" }>["variant"];
};

type BannerGeometry = { block: string; panel: string; photo: string; sizes: string };

/**
 * `split` is one tinted block with the photo beside the text. `overlay` is a photo as wide as the
 * page column: from lg a white panel stands in its lower start corner, and below lg, where that
 * panel would hide the photo, it only bites into the lower edge.
 */
function bannerGeometry(variant: BannerSectionProps["variant"]): BannerGeometry {
  return match(variant)
    .with("split", () => ({
      block: "bg-accent/5 rounded-surface grid overflow-hidden lg:grid-cols-[3fr_2fr] lg:items-center",
      panel: "p-6 sm:p-8 xl:p-12",
      photo: "",
      sizes: "(min-width: 1024px) 60vw, 100vw",
    }))
    .with("overlay", () => ({
      block: "relative",
      panel:
        "bg-background rounded-surface relative mx-4 -mt-10 p-6 sm:mx-8 sm:p-8 lg:absolute lg:inset-s-8 lg:bottom-8 lg:m-0 lg:max-w-sm",
      photo: "rounded-surface",
      sizes: "(min-width: 1536px) 1488px, 100vw",
    }))
    .exhaustive();
}

/**
 * The banner of the home page. Staff choose the photo; the slot, the panel and its words are ours,
 * so they say nothing about what the photo shows. The words always stand on a solid panel, never on
 * the photo, and the slot has its height before the photo arrives.
 */
export function BannerSection({ image, variant }: BannerSectionProps) {
  const geometry = bannerGeometry(variant);

  return (
    <section
      aria-labelledby="banner-heading"
      className="site-container py-section scroll-mt-header"
      id="banner"
    >
      <div className={geometry.block}>
        <div
          className={cn("bg-surface-secondary relative aspect-video overflow-hidden", geometry.photo)}
        >
          <BannerPhoto media={image} sizes={geometry.sizes} />
        </div>

        <div className={geometry.panel}>
          <h2 className="type-section-title text-balance" id="banner-heading">
            انتخاب بعدی‌تان همین‌جاست
          </h2>
          <p className="type-body text-muted mt-3 text-pretty">
            مدل‌ها، رنگ‌ها و قیمت هر تعداد را کنار هم ببینید و با خیال راحت انتخاب کنید.
          </p>
          <LinkButton className="mt-6 w-full sm:w-auto" href="/shop" size="lg">
            دیدن محصولات
            <ArrowLeft aria-hidden="true" className="size-6" />
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
