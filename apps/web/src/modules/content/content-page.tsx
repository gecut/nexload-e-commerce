import { formatDate } from "@/shared/lib/format";
import { CmsRichText } from "@/shared/ui/cms-rich-text";

type ContentPageProps = {
  content: unknown
  title: string
  updatedOn?: string | null
};

export function ContentPage({ content, title, updatedOn }: ContentPageProps) {
  return (
    <article className="bg-background pb-section pt-header-clear">
      <div className="site-container">
        <header className="mx-auto max-w-176 border-b pb-8">
          <h1 className="type-display text-balance">{title}</h1>
          {updatedOn ? (
            <p className="mt-4 type-caption font-semibold text-muted">
              آخرین به‌روزرسانی: <time dateTime={updatedOn}>{formatDate(updatedOn)}</time>
            </p>
          ) : null}
        </header>
        <div className="rich-text mx-auto max-w-176 py-10 type-body md:py-14">
          <CmsRichText data={content} />
        </div>
      </div>
    </article>
  );
}
