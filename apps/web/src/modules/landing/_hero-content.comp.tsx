import { buttonVariants } from "@heroui/styles";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

/**
 * The hero copy, centred at every width. On phones the two actions stack at full width; from sm
 * they sit side by side in the middle. On accent-blue ground the primary action is the
 * one white button with accent text; the secondary is a ghost that darkens the blue a little on
 * hover and press (black at 10%), which keeps its white label at 5.88:1. A white fill would drop it
 * under 4.5:1. The supporting line stays at full white for the same reason: any lower opacity drops
 * it under 4.5:1 on the accent (white is 4.98:1, 90% white 4.35:1).
 */
export function HeroContent() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center text-center">
      <h1 className="type-display font-semibold text-balance">
        کلاه مناسبت را پیدا کن؛ تکی یا تعدادی، با قیمت روشن.
      </h1>

      <p className="type-body mt-6 max-w-lg text-pretty">
        موجودی و قیمت هر پلهٔ تعداد را پیش از خرید ببین؛ سفارشت را آنلاین پیگیری
        کن.
      </p>

      <div className="gap-inline mt-8 flex w-full flex-col sm:w-auto sm:flex-row sm:justify-center">
        <Link
          className={buttonVariants({
            className:
              "text-accent w-full bg-white active:bg-white/92 sm:w-auto pointer-fine:hover:bg-white/95",
            size: "lg",
            variant: "primary",
          })}
          href="/shop"
        >
          مشاهده فروشگاه
          <ArrowLeft className="size-6" />
        </Link>

        <Link
          className={buttonVariants({
            className:
              "text-accent-foreground w-full bg-transparent active:bg-black/10 sm:w-auto pointer-fine:hover:bg-black/10",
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
