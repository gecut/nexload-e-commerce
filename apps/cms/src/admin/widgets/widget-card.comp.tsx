import { Link } from "@payloadcms/ui";
import { Children, type ReactNode } from "react";

const WIDGET_FAILED = "این بخش خوانده نشد. صفحه را دوباره باز کنید.";

type WidgetCardProps = {
  children?: ReactNode;
  /** Stands in the card when there are no children. */
  empty?: string;
  /** The read failed: only the title and one sentence are left. */
  failed?: boolean;
  /** One sentence below the title. */
  help?: string;
  /** Leads to the full list, below the content. */
  link?: { href: string; label: string };
  title: string;
};

/** The one card of the start page. */
export function WidgetCard({ children, empty, failed = false, help, link, title }: WidgetCardProps) {
  if (failed) {
    return (
      <section className="widget-card">
        <h2 className="widget-card__title">{title}</h2>
        <p className="widget-card__note">{WIDGET_FAILED}</p>
      </section>
    );
  }

  // `false` and an empty list are no content either.
  const isEmpty = Children.toArray(children).length === 0;

  return (
    <section className="widget-card">
      <h2 className="widget-card__title">{title}</h2>
      {help && <p className="widget-card__help">{help}</p>}
      {isEmpty ? empty && <p className="widget-card__note">{empty}</p> : children}
      {link && (
        <Link className="widget-card__link" href={link.href} prefetch={false}>
          {link.label}
        </Link>
      )}
    </section>
  );
}
