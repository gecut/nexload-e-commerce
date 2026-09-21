import { HeroArtwork } from "./_hero-artwork";
import { HeroContent } from "./_hero-content";

export function HeroSection() {
  return (
    <section className="bg-surface text-surface-foreground relative isolate mb-24 min-h-dvh overflow-hidden rounded-b-[2rem] md:min-h-184">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 text-accent bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[4rem_4rem] opacity-5"
      />

      <div className="site-container relative flex min-h-dvh flex-col items-center justify-center gap-3 pt-28 pb-10 md:min-h-184 md:flex-row md:gap-10 md:py-24">
        <HeroContent />

        <HeroArtwork />
      </div>
    </section>
  );
}
