import { match } from "ts-pattern";

import { siteAssets } from "@/shared/lib";
import { StaticImage } from "@/shared/ui";

import type { LandingData } from "./_data.types";

export type HeroCutout = {
  alt: string;
  size: "lg" | "md" | "sm";
  /** Where the cutout floats; each slot is one place in the composition, so two cutouts never share one. */
  slot: 1 | 2 | 3 | 4 | 5 | 6;
  src: string;
};

/**
 * The cutouts floating on the hero. The layout has six slots, so a new cutout only needs an entry
 * here and a square picture in `assets/source/shop/`. Slots 1 and 2 are composed to read as a finished pair while only two cutouts exist.
 */
export const heroCutouts: readonly HeroCutout[] = [
  { alt: "", size: "lg", slot: 1, src: siteAssets.heroMain },
  { alt: "", size: "md", slot: 2, src: siteAssets.heroSide },
];

type CutoutSize = {
  /** Rendered widths, never above 260px, so the 1080px sources stay sharp on 2× screens. */
  className: string;
  sizes: string;
};

type HeroVariant = LandingData["home"]["heroVariant"];

/** The compact hero carries the same cutouts smaller, so they fit its lower band. */
function cutoutSize(size: HeroCutout["size"], variant: HeroVariant): CutoutSize {
  return match({ size, variant })
    .with({ size: "lg", variant: "full" }, () => ({
      className: "w-52 xl:w-64",
      sizes: "(min-width: 1280px) 256px, 208px",
    }))
    .with({ size: "md", variant: "full" }, () => ({
      className: "w-32 lg:w-36 xl:w-44",
      sizes: "(min-width: 1280px) 176px, (min-width: 1024px) 144px, 128px",
    }))
    .with({ size: "sm", variant: "full" }, () => ({
      className: "w-20 lg:w-28 xl:w-32",
      sizes: "(min-width: 1280px) 128px, (min-width: 1024px) 112px, 80px",
    }))
    .with({ size: "lg", variant: "compact" }, () => ({
      className: "w-28 lg:w-44 xl:w-52",
      sizes: "(min-width: 1280px) 208px, (min-width: 1024px) 176px, 112px",
    }))
    .with({ size: "md", variant: "compact" }, () => ({
      className: "w-20 lg:w-28 xl:w-36",
      sizes: "(min-width: 1280px) 144px, (min-width: 1024px) 112px, 80px",
    }))
    .with({ size: "sm", variant: "compact" }, () => ({
      className: "w-16 lg:w-20 xl:w-24",
      sizes: "(min-width: 1280px) 96px, (min-width: 1024px) 80px, 64px",
    }))
    .exhaustive();
}

/**
 * Place, tilt and float timing of each slot. Below lg every slot sits in the band above the curve
 * that the copy leaves free (its bottom padding), so no cutout covers the headline; from lg the cutouts
 * sit beside the centred copy, end-side slots on the end side and start-side slots on the start
 * side. Slots 1 and 2 are composed as if tossed: the large cutout high on the end side, tilted one
 * way; the small one low on the start side, tilted the other way. Each slot drifts on its own
 * period and starts mid-drift (a negative delay), so the cutouts never move in step.
 */
function cutoutSlot(slot: HeroCutout["slot"]): string {
  return match(slot)
    .with(1, () => "bottom-14 -inset-e-6 -rotate-12 lg:top-1/5 lg:bottom-auto lg:hero-cutout-1-inset-lg xl:hero-cutout-1-inset-xl [animation-duration:9s]")
    .with(2, () => "bottom-3 inset-s-6 rotate-12 lg:bottom-1/4 lg:hero-cutout-2-inset-lg xl:hero-cutout-2-inset-xl [animation-delay:-4s] [animation-duration:7s]")
    .with(3, () => "bottom-32 inset-e-1/4 rotate-12 md:top-1/3 md:bottom-auto md:inset-e-1/3 [animation-delay:-2s] [animation-duration:10s]")
    .with(4, () => "bottom-6 inset-s-4 -rotate-6 md:top-1/2 md:bottom-auto md:inset-s-auto md:inset-e-0 [animation-delay:-6s] [animation-duration:8s]")
    .with(5, () => "bottom-36 inset-e-4 rotate-3 md:top-1/6 md:bottom-auto md:inset-e-2/5 [animation-delay:-1s] [animation-duration:9.5s]")
    .with(6, () => "bottom-28 inset-s-1/4 -rotate-3 md:bottom-1/6 md:inset-s-auto md:inset-e-1/2 [animation-delay:-5s] [animation-duration:6.5s]")
    .exhaustive();
}

/** Which side a slot's cutout slides in from on load (`.hero-cutout-enter` in globals.css). */
const enterSide = (slot: HeroCutout["slot"]) => (slot % 2 === 1 ? "end" : "start");

/**
 * The cutouts floating freely on the blue, behind the copy and the curve. Each carries a soft
 * white glow (`hero-cutout-glow`), its own, following the cutout.
 * Each slides in from its own side on load; the float runs on the inner element.
 */
export function HeroCutouts({ variant }: { variant: HeroVariant }) {
  return (
    // contain-paint: the cutouts slide in from outside of the hero, and the browser would count that as a layout shift.
    <div className="pointer-events-none absolute inset-0 select-none contain-paint">
      {heroCutouts.map((cutout) => {
        const size = cutoutSize(cutout.size, variant);

        return (
          <div
            key={cutout.slot}
            className={`absolute ${cutoutSlot(cutout.slot)} ${size.className} hero-cutout-enter`}
            data-enter={enterSide(cutout.slot)}
            data-hero-cutout=""
          >
            <div className="motion-safe:animate-cutout-float [animation-delay:inherit] [animation-duration:inherit]">
            {/* Every cutout is square, so one intrinsic size reserves the right box for each. */}
            <StaticImage
              alt={cutout.alt}
              className="hero-cutout-glow h-auto w-full"
              height={540}
              preload={cutout.size === "lg"}
              sizes={size.sizes}
              src={cutout.src}
              width={540}
            />
            </div>
          </div>
        );
      })}
    </div>
  );
}
