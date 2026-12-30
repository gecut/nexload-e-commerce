"use client";

import type { ComponentProps } from "react";

import Link from "next/link";

import type { CatalogAction } from "./_state.util";

import { useCatalogCommands } from "./listing.feature.client";

type CatalogActionLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & {
  action: CatalogAction;
};

export function CatalogActionLink({ action, children, ...props }: CatalogActionLinkProps) {
  const { commit, href } = useCatalogCommands();

  return <Link {...props} href={href(action)} onClick={(event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    commit(action);
  }}>{children}</Link>;
}
