import { Card } from "@heroui/react";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

import { BRAND_NAME } from "@/shared/config/labels";

type AuthShellProps = {
  children: React.ReactNode;
  description?: string;
  title?: string;
};

export function AuthShell({ children, description, title }: AuthShellProps) {
  return (
    <main
      className="bg-surface-tertiary grid min-h-svh place-items-center px-4 py-8"
      id="main-content"
    >
      <div className="w-full max-w-md space-y-6">
        <header className="gap-inline flex items-center justify-between px-1">
          <Link
            aria-label="بازگشت به صفحه اصلی"
            className="group text-foreground min-h-control-sm flex items-center gap-2 transition-opacity hover:opacity-80"
            href="/"
          >
            <span className="bg-surface-secondary text-accent rounded-control shadow-surface flex size-8 items-center justify-center">
              <BagIcon className="size-4.5" />
            </span>
            <span className="type-body font-semibold tracking-tight">
              {BRAND_NAME}
            </span>
          </Link>

          <Link
            className="group text-muted hover:text-foreground min-h-control-sm type-label flex items-center gap-1.5 transition-colors"
            href="/"
          >
            <span>بازگشت به فروشگاه</span>
            <ArrowLeftIcon className="duration-base size-4 transition-transform motion-safe:group-hover:-translate-x-1" />
          </Link>
        </header>

        <Card className="p-6">
          {title || description ? (
            <Card.Header className="space-y-2 pb-2">
              {title ? (
                <Card.Title className="type-section-title opacity-80">
                  {title}
                </Card.Title>
              ) : null}

              {description ? (
                <Card.Description>{description}</Card.Description>
              ) : null}
            </Card.Header>
          ) : null}
          <Card.Content>{children}</Card.Content>
        </Card>
      </div>
    </main>
  );
}
