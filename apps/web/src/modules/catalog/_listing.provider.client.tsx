"use client";

import type { ReactNode } from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryStates } from "nuqs";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { useRef, useState, useTransition } from "react";

import type { CatalogData } from "./_context.hook.client";
import type { CatalogAction, CatalogState } from "./_state.util";

import { CatalogCommandsContext, CatalogDataContext, CatalogStatusContext } from "./_context.hook.client";
import { catalogNavigation, catalogParsers, normalizeCatalogState, serializeCatalogState } from "./_state.util";

type CatalogProviderProps = CatalogData & {
  categorySlug?: string;
  applied: CatalogState;
  children: ReactNode;
};

function CatalogStore({ children, categorySlug, applied, ...data }: CatalogProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const locked = useRef(false);
  const [query, setQuery] = useQueryStates(catalogParsers, {
    shallow: false,
    history: "push",
    scroll: false,
    startTransition,
  });
  const filters = normalizeCatalogState({
    ...query,
    category: categorySlug ?? query.category,
    page: /\/page\/[^/]+\/?$/.test(pathname) ? applied.page : query.page,
  });
  const search = serializeCatalogState(new URLSearchParams(searchParams.toString()), query);
  const identity = `${pathname}${serializeCatalogState(filters)}`;
  const commit = (action: CatalogAction) => {
    if (pending || locked.current) return false;
    const destination = catalogNavigation(pathname, search, action);

    if (destination.href === `${pathname}${search}`) return true;
    locked.current = true;
    setError(null);
    startTransition(async () => {
      try {
        if (destination.pathname !== pathname) {
          router.push(destination.href, { scroll: false });
        } else {
          await setQuery(destination.state);
        }
      } catch {
        setError("به‌روزرسانی فیلترها انجام نشد. دوباره تلاش کنید.");
      } finally {
        locked.current = false;
      }
    });

    return true;
  };

  return (
    <CatalogDataContext value={data}>
      <CatalogStatusContext value={{ filters, routeCategory: categorySlug ?? null, identity, pending, error }}>
        <CatalogCommandsContext value={{ commit, href: (action) => catalogNavigation(pathname, search, action).href }}>
          {children}
        </CatalogCommandsContext>
      </CatalogStatusContext>
    </CatalogDataContext>
  );
}

export function CatalogProvider(props: CatalogProviderProps) {
  return <NuqsAdapter><CatalogStore {...props} /></NuqsAdapter>;
}
