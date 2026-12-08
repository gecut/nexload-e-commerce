import type { ComponentProps, ReactNode } from "react";

import { buttonVariants } from "@heroui/styles";
import Link from "next/link";

export type LinkButtonProps = Omit<
  ComponentProps<typeof Link>,
  "children" | "href"
> & {
  children: ReactNode;
  href: string;
  size?: "lg" | "md";
  /** HeroUI's `.button--outline` class renders as the flat soft style (a fill, no edge line; globals.css). */
  variant?: "ghost" | "outline" | "primary" | "secondary";
};

/** A navigation link with button styling: one anchor, never a button inside a link. */
export function LinkButton({
  children,
  className,
  href,
  size = "md",
  variant = "primary",
  ...props
}: LinkButtonProps) {
  return (
    <Link
      {...props}
      className={buttonVariants({ className, size, variant })}
      href={href}
    >
      {children}
    </Link>
  );
}
