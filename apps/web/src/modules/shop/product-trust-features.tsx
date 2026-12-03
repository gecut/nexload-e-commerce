import { VerifiedCheck as PaymentIcon } from "@solar-icons/react-perf/category/money/Linear";
import { ShieldCheck as ShieldIcon } from "@solar-icons/react-perf/category/security/Linear";
import {
  Delivery as DeliveryIcon,
  Box as ReturnIcon,
} from "@solar-icons/react-perf/category/ui/Linear";

const TRUST_ITEMS = [
  {
    description: "به تمام نقاط کشور",
    icon: DeliveryIcon,
    id: "delivery",
    title: "ارسال سریع",
  },
  {
    description: "تضمین بالاترین کیفیت",
    icon: ShieldIcon,
    id: "authenticity",
    title: "ضمانت اصالت",
  },
  {
    description: "بی‌قید و شرط تا ۱ هفته",
    icon: ReturnIcon,
    id: "return",
    title: "۷ روز بازگشت",
  },
  {
    description: "با کلیه کارت‌های شتاب",
    icon: PaymentIcon,
    id: "payment",
    title: "پرداخت امن",
  },
] as const;

export function ProductTrustFeatures({ className = "" }: { className?: string }) {
  return (
    <section
      aria-label="مزایای خرید"
      className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${className}`}
    >
      {TRUST_ITEMS.map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.id}
            className="bg-surface-secondary/70 border-border/60 flex items-center gap-3 rounded-xl border p-3 transition-colors hover:border-border"
          >
            <div className="bg-accent/10 text-accent flex size-9 shrink-0 items-center justify-center rounded-lg">
              <Icon className="size-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-foreground">{item.title}</h3>
              <p className="text-muted text-[11px] leading-tight line-clamp-1 mt-0.5">
                {item.description}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
