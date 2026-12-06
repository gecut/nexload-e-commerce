import { HeroArtwork } from "./_hero-artwork.comp";
import { HeroContent } from "./_hero-content.comp";

export function HeroSection() {
  return (
    <section className="bg-surface text-surface-foreground relative isolate min-h-svh overflow-hidden rounded-b-surface md:min-h-184">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 text-accent bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[4rem_4rem] opacity-5"
      />

      <div className="site-container relative flex min-h-svh flex-col items-center justify-start gap-block pt-header-clear pb-10 md:min-h-184 md:flex-row md:justify-center md:py-section">
        <HeroContent />

        <HeroArtwork />
      </div>
    </section>
  );
}
