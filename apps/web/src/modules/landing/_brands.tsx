import Image from "next/image";

import { brandLogos } from "@/shared/config/site";

export function BrandsSection() {
  const images = [...brandLogos, ...brandLogos];

  return (
    <section aria-label="برندهای همکار" className="mb-28 overflow-hidden py-3">
      <div className="brand-marquee flex w-max items-center gap-6" dir="ltr">
        {images.map((src, index) => (
          <div
            key={`${src}-${index}`}
            aria-hidden={index >= brandLogos.length}
            className="bg-background flex h-20 w-44 shrink-0 items-center justify-center rounded-2xl border p-4"
          >
            <Image
              alt={index < brandLogos.length ? "نشان برند همکار" : ""}
              className="max-h-12 w-auto object-contain grayscale transition hover:grayscale-0"
              height={64}
              src={src}
              width={176}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
