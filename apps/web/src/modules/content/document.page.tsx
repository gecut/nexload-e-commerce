import { formatDate } from "@/shared/lib";
import { CmsRichText } from "@/shared/ui";

type ContentPageProps = {
  content: unknown;
  title: string;
  updatedOn?: string | null;
};

export function ContentPage({ content, title, updatedOn }: ContentPageProps) {
  return (
    <article className="bg-background pb-section pt-header-clear">
      <div className="site-container">
        <header className="mx-auto max-w-176 pb-8">
          <h1 className="type-display text-balance">{title}</h1>
          {updatedOn ? (
            <p className="type-caption text-muted mt-4 font-semibold">
              آخرین به‌روزرسانی:{" "}
              <time dateTime={updatedOn}>{formatDate(updatedOn)}</time>
            </p>
          ) : null}
        </header>
        <div className="rich-text type-body mx-auto max-w-176 py-10 md:py-14">
          <CmsRichText data={content} />
        </div>
      </div>
    </article>
  );
}
