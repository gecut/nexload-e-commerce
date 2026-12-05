import { Card } from "@heroui/react";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

import { defaultStoreName } from "@/shared/config/site";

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
        <header className="flex items-center justify-between gap-inline px-1">
          <Link
            aria-label="بازگشت به صفحه اصلی"
            className="group text-foreground flex min-h-control-sm items-center gap-2 transition-opacity hover:opacity-80"
            href="/"
          >
            <span className="bg-surface-secondary text-accent flex size-8 items-center justify-center rounded-control shadow-surface">
              <BagIcon className="size-4.5" />
            </span>
            <span className="type-body font-semibold tracking-tight">
              {defaultStoreName}
            </span>
          </Link>

          <Link
            className="group text-muted hover:text-foreground flex min-h-control-sm items-center gap-1.5 type-label transition-colors"
            href="/"
          >
            <span>بازگشت به فروشگاه</span>
            <ArrowLeftIcon className="size-4 transition-transform duration-base motion-safe:group-hover:-translate-x-1" />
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
