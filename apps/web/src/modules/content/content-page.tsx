import { formatDate } from "@/shared/lib/format";
import { CmsRichText } from "@/shared/ui/cms-rich-text";

type ContentPageProps = {
  content: unknown
  title: string
  updatedOn?: string | null
};

export function ContentPage({ content, title, updatedOn }: ContentPageProps) {
  return (
    <article className="bg-background pb-20 pt-28 md:pt-32">
      <div className="site-container">
        <header className="mx-auto max-w-[44rem] border-b pb-8">
          <h1 className="type-display text-balance">{title}</h1>
          {updatedOn ? (
            <p className="mt-4 type-caption font-semibold text-muted">
              آخرین به‌روزرسانی: <time dateTime={updatedOn}>{formatDate(updatedOn)}</time>
            </p>
          ) : null}
        </header>
        <div className="rich-text mx-auto max-w-[44rem] py-10 type-body md:py-14">
          <CmsRichText data={content} />
        </div>
      </div>
    </article>
  );
}
