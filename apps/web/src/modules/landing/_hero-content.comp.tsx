import { buttonVariants, cn } from "@heroui/styles";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import type { LandingData } from "./_data.types";

export type HeroContentProps = { variant: LandingData["home"]["heroVariant"] };

type HeroCopyClasses = { actions: string; line: string; title: string };

function heroCopyClasses(variant: HeroContentProps["variant"]): HeroCopyClasses {
  return match(variant)
    .with("full", () => ({ actions: "mt-8", line: "mt-6", title: "type-display" }))
    .with("compact", () => ({ actions: "mt-6", line: "mt-3", title: "type-page-title" }))
    .exhaustive();
}

/**
 * The hero copy, centred at every width. The two actions sit side by side at every width, as equal halves
 * on a phone, so the copy stays short above the hats, and with less padding on the narrowest phones, where both labels
 * would run over the edge; from sm they take their own width. On accent-blue ground the primary action is the
 * one white button with accent text; the secondary is a ghost that darkens the blue a little on
 * hover and press (black at 10%), which keeps its white label at 5.88:1. A white fill would drop it
 * under 4.5:1. The supporting line stays at full white for the same reason: any lower opacity drops
 * it under 4.5:1 on the accent (white is 4.98:1, 90% white 4.35:1).
 */
export function HeroContent({ variant }: HeroContentProps) {
  const classes = heroCopyClasses(variant);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center text-center">
      <h1 className={cn("font-semibold text-balance", classes.title)}>
        کلاه مناسبت را پیدا کن؛ تکی یا تعدادی، با قیمت روشن.
      </h1>

      <p className={cn("type-body max-w-lg text-pretty", classes.line)}>
        موجودی و قیمت هر پلهٔ تعداد را پیش از خرید ببین؛ سفارشت را آنلاین پیگیری
        کن.
      </p>

      <div className={cn("gap-inline flex w-full sm:w-auto sm:justify-center", classes.actions)}>
        <Link
          className={buttonVariants({
            className:
              "text-accent flex-1 whitespace-nowrap max-[22.5rem]:px-3 bg-white active:bg-white/92 sm:flex-none pointer-fine:hover:bg-white/95",
            size: "lg",
            variant: "primary",
          })}
          href="/shop"
        >
          مشاهده فروشگاه
          <ArrowLeft className="hidden size-6 min-[25rem]:block" />
        </Link>

        <Link
          className={buttonVariants({
            className:
              "text-accent-foreground flex-1 whitespace-nowrap max-[22.5rem]:px-3 bg-white/10 active:bg-black/10 sm:flex-none sm:bg-transparent pointer-fine:hover:bg-black/10",
            size: "lg",
            variant: "ghost",
          })}
          href="/about-us"
        >
          آشنایی با ما
        </Link>
      </div>
    </div>
  );
}
