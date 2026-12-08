import { LinkButton } from "@/shared/ui";

/** The home-page call-to-action band (DESIGN-SKILLS §6): one accent block that leads to the custom-order wizard. */
export function CustomOrderBand() {
  return (
    <section className="site-container">
      <div className="rounded-surface bg-accent text-accent-foreground focus-on-accent p-block">
        <h2 className="type-section-title">کلاه با طرح خودتان</h2>
        <p className="mt-3">مدل، پارچه و رنگ را انتخاب کنید و قیمت را همان لحظه ببینید.</p>
        <LinkButton className="mt-6 bg-accent-foreground text-accent" href="/custom-order">
          شروع سفارش اختصاصی
        </LinkButton>
      </div>
    </section>
  );
}
