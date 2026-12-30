"use client";

import type { ReactNode } from "react";

import { createContext, useContext, useState } from "react";

import type { CatalogDraftScope } from "./_draft.util";
import type { CatalogFilterValues } from "./_state.util";

import { draftPatch, emptyDraft, filterDraft } from "./_draft.util";
import { offersSaleFilter } from "./_filter-labels.util";
import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./listing.feature.client";

type CatalogDraftContextValue = {
  draft: CatalogFilterValues;
  /** Whether the visitor may choose to see only products on sale. */
  offersSale: boolean;
  update: (patch: Partial<CatalogFilterValues>) => void;
  clear: () => void;
  apply: () => void;
};
const CatalogDraftContext = createContext<CatalogDraftContextValue | null>(null);
type CatalogFilterDraftProviderProps = { scope: CatalogDraftScope; children: ReactNode; resetOnNavigation?: boolean };

function DraftSession({ scope, children }: CatalogFilterDraftProviderProps) {
  const { facets } = useCatalogData();
  const { filters } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const [draft, setDraft] = useState(() => filterDraft(filters));

  return (
    <CatalogDraftContext value={{
      draft,
      offersSale: offersSaleFilter(draft, facets),
      update: (patch) => setDraft((current) => ({ ...current, ...patch })),
      clear: () => setDraft((current) => emptyDraft(scope, current)),
      apply: () => commit({ type: "filters", patch: draftPatch(scope, draft) }),
    }}>
      {children}
    </CatalogDraftContext>
  );
}
export function CatalogFilterDraftProvider(props: CatalogFilterDraftProviderProps) {
  const { identity } = useCatalogStatus();

  return <DraftSession key={`${props.resetOnNavigation === false ? "session" : identity}:${props.scope}`} {...props} />;
}
export function useCatalogDraft() {
  const value = useContext(CatalogDraftContext);

  if (!value) throw new Error("CatalogFilterDraftProvider is required");

  return value;
}
