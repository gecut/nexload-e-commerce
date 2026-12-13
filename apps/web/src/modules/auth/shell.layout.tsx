import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import Image from "next/image";
import Link from "next/link";

import { BRAND_NAME, brandAssets } from "@/shared/lib";

import { AuthBrandPanel } from "./_brand-panel.comp";
import { AuthHeading, type AuthHeadingProps } from "./_heading.comp";

type AuthShellProps = {
  children: React.ReactNode;
  /** The page heading; a page whose heading follows its steps renders `AuthHeading` itself. */
  heading?: AuthHeadingProps;
};

/**
 * The page around every auth step: the white page, the brand mark home, a quiet way back to the
 * store, and one card that holds the whole form, so the eye knows where to rest. The card is two
 * flat fills, the accent brand panel and the form half in the faint grey of the storefront's cards,
 * with no edge and no depth. Its fields drop every line (`.form-card` in globals.css) and take the
 * full surface-secondary grey, one plane below the faint fill, so they still read as fields.
 */
export function AuthShell({ children, heading }: AuthShellProps) {
  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr]" id="main-content">
      <header className="site-container flex items-center justify-between gap-4 py-5">
        <Link
          className="min-h-control-sm flex shrink-0 items-center gap-2"
          href="/"
        >
          <Image
            alt=""
            height={30}
            src={brandAssets.brandmark}
            unoptimized
            width={40}
          />
          <span className="type-body font-semibold">{BRAND_NAME}</span>
        </Link>
        <Link
          className="group text-muted pointer-fine:hover:text-foreground type-caption min-h-control-sm duration-fast ease-standard flex items-center gap-1.5 font-semibold transition-colors"
          href="/"
        >
          <ArrowRight
            aria-hidden="true"
            className="duration-base ease-standard size-4 transition-transform motion-safe:pointer-fine:group-hover:translate-x-0.5"
          />
          <span>بازگشت به فروشگاه</span>
        </Link>
      </header>

      {/* Top-aligned on a phone, so the keyboard never pushes the field out of view; centred above. */}
      <div className="site-container pb-section grid content-start pt-8 sm:content-center sm:pt-0">
        <div className="form-card rounded-surface mx-auto grid w-full max-w-md overflow-hidden lg:max-w-5xl lg:grid-cols-[5fr_6fr]">
          <AuthBrandPanel />
          <div className="bg-surface-secondary/40 grid content-center p-6 sm:p-10 lg:p-14 [--form-card-field:var(--surface-secondary)]">
            <div className="mx-auto grid w-full max-w-sm gap-8">
              {heading ? <AuthHeading {...heading} /> : null}
              {children}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
