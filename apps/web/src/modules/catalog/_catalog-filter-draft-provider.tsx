"use client";

import type { ReactNode } from "react";

import { createContext, useContext, useState } from "react";

import type { CatalogDraftScope } from "./_catalog-draft";
import type { CatalogFilterValues } from "./_catalog-state";

import { useCatalogCommands, useCatalogStatus } from "./_catalog-context";
import { draftPatch, emptyDraft, filterDraft } from "./_catalog-draft";

type CatalogDraftContextValue = {
  draft: CatalogFilterValues;
  update: (patch: Partial<CatalogFilterValues>) => void;
  clear: () => void;
  apply: () => boolean;
};
const CatalogDraftContext = createContext<CatalogDraftContextValue | null>(null);
type CatalogFilterDraftProviderProps = { scope: CatalogDraftScope; children: ReactNode; resetOnNavigation?: boolean };

function DraftSession({ scope, children }: CatalogFilterDraftProviderProps) {
  const { filters } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const [initial] = useState(() => filterDraft(filters));
  const [draft, setDraft] = useState(initial);

  return (
    <CatalogDraftContext value={{
      draft,
      update: (patch) => setDraft((current) => ({ ...current, ...patch })),
      clear: () => setDraft((current) => emptyDraft(scope, current)),
      apply: () => commit({ type: "filters", patch: draftPatch(scope, draft, initial) }),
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
