import { HeroCurve } from "./_hero-curve.comp";

export type PreviewNoticeProps = {
  description: string;
  /** Announces the notice while the page is on its way. */
  isLoading?: boolean;
  title: string;
};

/** A short message in place of the page, on the ground of the hero: the header over it stays white. */
export function PreviewNotice({ description, isLoading = false, title }: PreviewNoticeProps) {
  return (
    <div className="pb-section">
      <section
        className="bg-accent text-accent-foreground landing-hero-min-height flex flex-col"
        data-landing-hero=""
        role={isLoading ? "status" : undefined}
      >
        <div className="site-container pt-header-clear pb-section flex flex-1 flex-col items-center justify-center text-center">
          <h1 className="type-page-title max-w-xl text-balance">{title}</h1>
          <p className="type-body mt-3 max-w-lg text-pretty">{description}</p>
        </div>
        <HeroCurve target={null} />
      </section>
    </div>
  );
}
