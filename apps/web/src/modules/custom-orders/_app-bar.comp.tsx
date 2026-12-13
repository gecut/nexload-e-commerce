import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

/** Top bar of the custom-order app shell below lg: the page title and a way out to the home page. */
export function CustomOrderAppBar() {
  return (
    <div className="app-bar-safe-padding shrink-0 lg:hidden">
      <div className="site-container flex min-h-14 items-center justify-between gap-3">
        <h1 className="type-section-title font-semibold">سفارش اختصاصی کلاه</h1>
        <Link aria-label="خروج از سفارش اختصاصی" className="grid size-11 place-items-center rounded-full" href="/">
          <CloseCircle aria-hidden className="size-6" />
        </Link>
      </div>
    </div>
  );
}
