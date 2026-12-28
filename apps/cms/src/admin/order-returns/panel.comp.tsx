"use client";

import { useDocumentInfo } from "@payloadcms/ui";
import { useCallback } from "react";

import { PanelFrame } from "@/shared/ui/panel-frame.comp.client";
import { useStaffPanel } from "@/shared/ui/staff-panel.hook";

import { readReturn } from "./_operations.adapter";
import { ReturnPanelView } from "./_panel-view.comp";
import { useReturnPhotos } from "./_photos.hook";

type LoadedPanelProps = { returnId: number | string };

function LoadedPanel({ returnId }: LoadedPanelProps) {
  const load = useCallback(() => readReturn({ returnId }), [returnId]);
  const { blocked, busy, dismiss, refusal, retry, run, state } = useStaffPanel(load);
  const photoUrls = useReturnPhotos(state.kind === "ready" ? state.view.request.photoIds : []);

  return (
    <PanelFrame failure="اطلاعات درخواست خوانده نشد." refusal={refusal} retry={retry} state={state}>
      {(view) => (
        <ReturnPanelView
          blocked={blocked}
          busy={busy}
          dismiss={dismiss}
          photoUrls={photoUrls}
          refusal={refusal}
          run={run}
          view={view}
        />
      )}
    </PanelFrame>
  );
}

/** The staff panel at the top of a request to send an item back. Only a customer creates one, so without an id it is empty. */
export function OrderReturnPanel() {
  const { id } = useDocumentInfo();

  if (id === undefined) return null;

  // Payload can go on to another request without a remount; a refusal belongs to its own request.
  return <LoadedPanel key={id} returnId={id} />;
}
