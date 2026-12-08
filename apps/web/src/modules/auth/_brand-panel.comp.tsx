import type { ReactNode } from "react";

import { Heart } from "@solar-icons/react-perf/category/like/Linear";
import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";
import { Box } from "@solar-icons/react-perf/category/ui/Linear";

import { siteAssets } from "@/shared/lib";
import { StaticImage } from "@/shared/ui";

type PerkProps = { children: ReactNode; icon: ReactNode };

function Perk({ children, icon }: PerkProps) {
  return (
    <li className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="rounded-soft grid size-9 shrink-0 place-items-center bg-white/15 [&_svg]:size-5"
      >
        {icon}
      </span>
      {children}
    </li>
  );
}

/**
 * The brand half of the auth card: solid accent blue, as on the home hero, with what an account
 * keeps for the visitor and the hero's two hat cutouts tossed in at the foot. Flat: colour and
 * space only, no edge and no shadow. Below lg it folds into a short band above the form.
 */
export function AuthBrandPanel() {
  return (
    <aside className="bg-accent text-accent-foreground relative isolate overflow-hidden px-6 py-6 sm:px-8 lg:px-12 lg:pt-12 lg:pb-56">
      <div className="relative z-10 grid gap-1.5 pe-24 lg:gap-8 lg:pe-0">
        <p className="type-body lg:type-page-title font-semibold text-balance">
          همه‌چیز خریدتان، یک‌جا
        </p>
        <p className="type-caption lg:hidden">
          سفارش‌ها، آدرس‌ها و علاقه‌مندی‌ها در حساب شما می‌ماند.
        </p>
        <ul className="type-body hidden gap-4 lg:grid">
          <Perk icon={<Box />}>پیگیری وضعیت سفارش‌ها</Perk>
          <Perk icon={<MapPoint />}>آدرس‌های ذخیره‌شده برای خرید سریع‌تر</Perk>
          <Perk icon={<Heart />}>فهرست علاقه‌مندی‌های شما</Perk>
        </ul>
      </div>

      {/* Decorative: the hero's cutouts, partly cropped by the panel's corner. */}
      <div aria-hidden="true" className="pointer-events-none select-none">
        <StaticImage
          alt=""
          className="absolute -inset-e-4 -bottom-6 h-auto w-28 -rotate-12 lg:-inset-e-6 lg:-bottom-10 lg:w-60"
          height={540}
          sizes="(min-width: 1024px) 240px, 112px"
          src={siteAssets.grayHat}
          width={540}
        />
        <StaticImage
          alt=""
          className="absolute -bottom-4 hidden h-auto w-36 rotate-12 lg:inset-s-10 lg:block"
          height={540}
          sizes="144px"
          src={siteAssets.orangeHat}
          width={540}
        />
      </div>
    </aside>
  );
}
