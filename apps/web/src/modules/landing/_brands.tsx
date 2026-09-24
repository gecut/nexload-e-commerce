
import { brandLogos } from "@/shared/config/site";
import { Marquee } from "@/shared/ui/marquee";
import { ProgressiveBlur } from "@/shared/ui/progressive-blur";
import { StaticImage as Image } from "@/shared/ui/static-image";

function BrandCard({ src }: { src: string }) {
  return (
    <div className="group/brand bg-surface/50 border-border/70 hover:border-accent/40 hover:bg-surface flex h-20 w-44 shrink-0 items-center justify-center rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <Image
        alt="نشان برند همکار"
        className="max-h-10 w-auto object-contain opacity-70 grayscale transition-all duration-300 group-hover/brand:scale-105 group-hover/brand:opacity-100 group-hover/brand:grayscale-0"
        height={48}
        src={src}
        width={140}
      />
    </div>
  );
}

export function BrandsSection() {
  const reversedLogos = [...brandLogos].reverse();

  return (
    <section
      aria-labelledby="brands-heading"
      className="overflow-hidden py-12 md:py-16"
    >
      <div className="site-container">
        <div className="mx-auto max-w-2xl text-center">
          <h2
            className="text-foreground text-xl font-bold text-balance md:text-2xl"
            id="brands-heading"
          >
            همکاری با برندها و سازمان‌ها
          </h2>
          <p className="text-foreground/60 mt-2 text-xs leading-relaxed md:text-sm">
            طراحی و تولید اختصاصی انواع کلاه با متریال مرغوب و استانداردهای کیفی
            بالا برای مجموعه‌ها و تیم‌های معتبر.
          </p>
        </div>
      </div>

      <div className="relative mt-8 flex flex-col gap-3.5 overflow-hidden">
        {/* Soft edge blur fade */}
        <ProgressiveBlur
          className="max-w-20 sm:max-w-28 md:max-w-36"
          position="sides"
          width="20%"
        />
        <div className="from-background via-background/60 pointer-events-none absolute inset-y-0 left-0 z-20 w-20 bg-gradient-to-r to-transparent sm:w-28 md:w-36" />
        <div className="from-background via-background/60 pointer-events-none absolute inset-y-0 right-0 z-20 w-20 bg-gradient-to-l to-transparent sm:w-28 md:w-36" />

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
