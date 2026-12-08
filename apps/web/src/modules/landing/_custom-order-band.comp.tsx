import { LinkButton } from "@/shared/ui";

export function CustomOrderBand() {
  return (
    <section className="site-container">
      <div className="rounded-surface bg-accent p-block px-6 text-white">
        <h2 className="type-section-title">کلاه با طرح خودتان</h2>
        <p className="mt-3">مدل، پارچه و رنگ را انتخاب کنید و قیمت را همان لحظه ببینید.</p>
        <LinkButton className="mt-6 bg-white text-accent" href="/custom-order">
          شروع سفارش اختصاصی
        </LinkButton>
      </div>
    </section>
  );
}
