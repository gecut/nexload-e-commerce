
import { brandLogos } from "@/shared/config/site";
import { Marquee } from "@/shared/ui/marquee";
import { ProgressiveBlur } from "@/shared/ui/progressive-blur";
import { StaticImage as Image } from "@/shared/ui/static-image";

function BrandCard({ src }: { src: string }) {
  return (
    <div className="group/brand bg-surface/50 border-border/70 hover:border-accent/40 hover:bg-surface flex h-20 w-44 shrink-0 items-center justify-center rounded-card border p-4 transition-all duration-base motion-safe:hover:-translate-y-0.5 hover:shadow-raised">
      <Image
        alt="نشان برند همکار"
        className="max-h-10 w-auto object-contain opacity-70 grayscale transition-all duration-base motion-safe:group-hover/brand:scale-105 group-hover/brand:opacity-100 group-hover/brand:grayscale-0"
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
      className="space-y-block overflow-hidden py-section"
    >
      <div className="site-container">
        <div className="mx-auto max-w-2xl text-center">
          <h2
            className="text-foreground type-page-title text-balance"
            id="brands-heading"
          >
            همکاری با برندها و سازمان‌ها
          </h2>
          <p className="text-muted mt-2 type-body">
            طراحی و تولید اختصاصی انواع کلاه با متریال مرغوب و استانداردهای کیفی
            بالا برای مجموعه‌ها و تیم‌های معتبر.
          </p>
        </div>
      </div>

      <div className="relative isolate flex flex-col gap-3.5 overflow-hidden">
        {/* Soft edge blur fade */}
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
