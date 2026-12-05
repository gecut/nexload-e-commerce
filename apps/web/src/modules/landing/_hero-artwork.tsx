import { BRAND_NAME } from "@/shared/config/labels";
import { siteAssets } from "@/shared/config/site";
import { StaticImage as Image } from "@/shared/ui/static-image";


export function HeroArtwork() {
  return (
    <div className="relative isolate order-2 h-58 w-full max-w-90 shrink-0 md:h-120 md:hero-artwork-width md:max-w-130">
      <div className="bg-accent absolute inset-8 z-0 rotate-6 overflow-hidden rounded-surface shadow-raised">
        <Image
          alt={`مدل کلاه ${BRAND_NAME}`}
          className="-rotate-6 overflow-visible object-cover object-top"
          fill
          preload
          sizes="(min-width: 768px) min(calc(48vw - 4rem), 28.5rem), min(calc(100vw - 4rem), 18.5rem)"
          src={siteAssets.heroPerson}
        />
      </div>

      <div className="absolute inset-s-2 top-4 z-10 w-24 -rotate-16 drop-shadow-2xl sm:w-28 md:hero-hat-overhang-start md:top-8 md:w-48">
        <Image
          alt="کلاه طوسی"
          className="size-full object-contain"
          height={540}
          sizes="(min-width: 768px) 192px, (min-width: 640px) 112px, 96px"
          src={siteAssets.grayHat}
          width={540}
        />
      </div>

      <div className="absolute inset-e-2 bottom-4 z-10 w-28 rotate-12 drop-shadow-2xl sm:w-32 md:hero-hat-overhang-end md:bottom-12 md:w-56">
        <Image
          alt="کلاه نارنجی"
          className="size-full object-contain"
          height={500}
          sizes="(min-width: 768px) 224px, (min-width: 640px) 128px, 112px"
          src={siteAssets.orangeHat}
          width={500}
        />
      </div>
    </div>
  );
}
