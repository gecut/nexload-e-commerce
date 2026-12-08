import { brandLogos } from "@/shared/lib";
import {
  Marquee,
  ProgressiveBlur,
  SectionHeader,
  StaticImage,
} from "@/shared/ui";

function BrandCard({ src }: { src: string }) {
  return (
    // Flat: the logo stands in space, with no card edge line around it (spec §1.3).
    <div className="group/brand flex h-20 w-44 shrink-0 items-center justify-center p-4">
      <StaticImage
        alt="نشان برند همکار"
        className="max-h-10 w-auto object-contain"
        height={48}
        src={src}
        width={140}
      />
    </div>
  );
}

export function BrandsSection() {
  if (brandLogos.length === 0) return null;

  const reversedLogos = [...brandLogos].reverse();

  return (
    <section
      aria-labelledby="brands-heading"
      className="space-y-block py-section overflow-hidden"
    >
      <div className="site-container">
        <SectionHeader
          align="center"
          description="طراحی و تولید اختصاصی انواع کلاه با متریال مرغوب و استانداردهای کیفی بالا برای مجموعه‌ها و تیم‌های معتبر."
          id="brands-heading"
          title="همکاری با برندها و سازمان‌ها"
        />
      </div>

      <div className="relative isolate flex flex-col gap-3.5 overflow-hidden">
        <ProgressiveBlur
          className="max-w-20 sm:max-w-28 md:max-w-36"
          position="sides"
          width="20%"
        />
        <div className="from-background via-background/60 pointer-events-none absolute inset-y-0 inset-e-0 z-10 w-20 bg-gradient-to-r to-transparent sm:w-28 md:w-36" />
        <div className="from-background via-background/60 pointer-events-none absolute inset-y-0 inset-s-0 z-10 w-20 bg-gradient-to-l to-transparent sm:w-28 md:w-36" />

        <Marquee
          className="py-1.5 [--duration:32s] [--gap:1.25rem]"
          dir="ltr"
          pauseOnHover
        >
          {brandLogos.map((src, index) => (
            <BrandCard key={`r1-${src}-${index}`} src={src} />
          ))}
        </Marquee>

        <Marquee
          className="py-1.5 [--duration:32s] [--gap:1.25rem]"
          dir="ltr"
          pauseOnHover
          reverse
        >
          {reversedLogos.map((src, index) => (
            <BrandCard key={`r2-${src}-${index}`} src={src} />
          ))}
        </Marquee>
      </div>
    </section>
  );
}
