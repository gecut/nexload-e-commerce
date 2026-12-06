"use client";

import type { ComponentProps } from "react";

import Link from "next/link";

import type { CatalogAction } from "./_state.util";

import { useCatalogCommands, useCatalogStatus } from "./_context.hook.client";

type CatalogActionLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & {
  action: CatalogAction;
};

export function CatalogActionLink({ action, children, ...props }: CatalogActionLinkProps) {
  const { commit, href } = useCatalogCommands();
  const { pending } = useCatalogStatus();

  return <Link {...props} aria-disabled={pending || undefined} href={href(action)} onClick={(event) => {
    if (pending) { event.preventDefault();

 return; }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    commit(action);
  }}>{children}</Link>;
}
