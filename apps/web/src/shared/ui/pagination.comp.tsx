import type { MouseEvent, ReactNode } from "react";

import { Button } from "@heroui/react";
import { buttonVariants, cn } from "@heroui/styles";
import {
  AltArrowLeft,
  AltArrowRight,
} from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { Fragment } from "react";

import { formatNumber } from "@/shared/lib";

import { pageLinkClick, pageWindow } from "./_pagination.util";

type PaginationBaseProps = {
  className?: string;
  currentPage: number;
  /** Blocks every page change, for example while a transition is pending. */
  isDisabled?: boolean;
  totalPages: number;
};

/**
 * Link mode renders `next/link` anchors. A Server Component may pass only
 * `hrefFor`: `onNavigate` and `isDisabled` attach a click handler, so they
 * need a Client Component caller.
 */
type PaginationLinkProps = PaginationBaseProps & {
  hrefFor: (page: number) => string;
  /** Takes over a plain primary click; a modified click keeps the href. */
  onNavigate?: (page: number) => void;
};

/** Button mode is for a state-paged list that has no page URL. */
type PaginationButtonProps = PaginationBaseProps & {
  onPageChange: (page: number) => void;
};

export type PaginationProps = PaginationButtonProps | PaginationLinkProps;

const previousLabel = "صفحه قبل";
const nextLabel = "صفحه بعد";

function pageLabel(page: number): string {
  return `صفحه ${formatNumber(page)}`;
}

export function Pagination(props: PaginationProps) {
  const { className, totalPages } = props;

  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="صفحه‌بندی"
      className={cn(
        "gap-inline flex flex-wrap items-center justify-center",
        className,
      )}
    >
      {"hrefFor" in props ? (
        <PaginationLinks {...props} />
      ) : (
        <PaginationButtons {...props} />
      )}
    </nav>
  );
}

function PageGap() {
  return <span className="text-muted px-1">…</span>;
}

function PaginationLinks({
  currentPage,
  hrefFor,
  isDisabled = false,
  onNavigate,
  totalPages,
}: PaginationLinkProps) {
  const clickHandler =
    onNavigate || isDisabled
      ? (page: number) => (event: MouseEvent<HTMLAnchorElement>) => {
          const action = pageLinkClick(event, {
            hasNavigate: Boolean(onNavigate),
            isDisabled,
          });

          if (action === "native") return;
          event.preventDefault();
          if (action === "navigate") onNavigate?.(page);
        }
      : undefined;

  function pageLink(
    page: number,
    content: ReactNode,
    label: string,
    isCurrent = false,
  ) {
    return (
      <Link
        aria-current={isCurrent ? "page" : undefined}
        aria-disabled={isDisabled || undefined}
        aria-label={label}
        className={buttonVariants({
          isIconOnly: true,
          size: "sm",
          variant: isCurrent ? "primary" : "outline",
        })}
        href={hrefFor(page)}
        onClick={clickHandler?.(page)}
      >
        {content}
      </Link>
    );
  }

  function edge(
    page: number,
    content: ReactNode,
    label: string,
    isAvailable: boolean,
  ) {
    return isAvailable ? (
      pageLink(page, content, label)
    ) : (
      <span
        aria-disabled="true"
        aria-label={label}
        className={buttonVariants({
          isIconOnly: true,
          size: "sm",
          variant: "outline",
        })}
        role="link"
      >
        {content}
      </span>
    );
  }

  return (
    <>
      {edge(
        currentPage - 1,
        <AltArrowRight className="size-5" />,
        previousLabel,
        currentPage > 1,
      )}
      {pageWindow(currentPage, totalPages).map((page, index) =>
        page === null ? (
          <PageGap key={`gap-${index}`} />
        ) : (
          <Fragment key={page}>
            {pageLink(
              page,
              formatNumber(page),
              pageLabel(page),
              page === currentPage,
            )}
          </Fragment>
        ),
      )}
      {edge(
        currentPage + 1,
        <AltArrowLeft className="size-5" />,
        nextLabel,
        currentPage < totalPages,
      )}
    </>
  );
}

function PaginationButtons({
  currentPage,
  isDisabled = false,
  onPageChange,
  totalPages,
}: PaginationButtonProps) {
  return (
    <>
      <Button
        aria-label={previousLabel}
        isDisabled={isDisabled || currentPage <= 1}
        isIconOnly
        onPress={() => onPageChange(currentPage - 1)}
        size="sm"
        variant="outline"
      >
        <AltArrowRight className="size-5" />
      </Button>
      {pageWindow(currentPage, totalPages).map((page, index) =>
        page === null ? (
          <PageGap key={`gap-${index}`} />
        ) : (
          <Button
            key={page}
            aria-current={page === currentPage ? "page" : undefined}
            aria-label={pageLabel(page)}
            isDisabled={isDisabled}
            isIconOnly
            onPress={() => onPageChange(page)}
            size="sm"
            variant={page === currentPage ? "primary" : "outline"}
          >
            {formatNumber(page)}
          </Button>
        ),
      )}
      <Button
        aria-label={nextLabel}
        isDisabled={isDisabled || currentPage >= totalPages}
        isIconOnly
        onPress={() => onPageChange(currentPage + 1)}
        size="sm"
        variant="outline"
      >
        <AltArrowLeft className="size-5" />
      </Button>
    </>
  );
}
