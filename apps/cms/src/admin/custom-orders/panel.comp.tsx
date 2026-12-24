"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useAuth, useDocumentInfo } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";

import { isAdmin } from "@/shared/lib/principal.access";
import { PanelFrame } from "@/shared/ui/panel-frame.comp.client";
import { useStaffPanel } from "@/shared/ui/staff-panel.hook";

import { type DownloadedFilePreview, previewFileIds } from "./_file-preview.util";
import { customOrderOperationsClient } from "./_operations.adapter";
import { CustomOrderPanelView } from "./_panel-view.comp";
import { filePlaces } from "./_placements.comp";

type CustomOrderId = CustomOrderStaffView["order"]["id"];
type FileId = CustomOrderStaffView["files"][number]["id"];

function triggerBrowserDownload(file: DownloadedFilePreview): void {
  const binary = atob(file.contentBase64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const blob = new Blob([bytes], { type: file.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = file.filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

type LoadedPanelProps = { customOrderId: CustomOrderId };

const LoadedPanel = ({ customOrderId }: LoadedPanelProps) => {
  const { user } = useAuth();
  const load = useCallback(
    () => customOrderOperationsClient().customOrders.getStaffView({ customOrderId }),
    [customOrderId],
  );
  const { blocked, busy, dismiss, refusal, retry, run, state } = useStaffPanel(load);
  const [filePreviews, setFilePreviews] = useState<Record<string, DownloadedFilePreview>>({});

  // Only active PNG and JPEG files are downloaded, for the print card thumbnails; other artwork prints its filename.
  const previewIdsKey = state.kind === "ready" ? previewFileIds(state.view.files).join(",") : "";

  useEffect(() => {
    // A stale preview of a replaced file is harmless: the print card looks previews up by the active file id.
    if (previewIdsKey === "") return;
    let active = true;
    const ids = previewIdsKey.split(",");

    void Promise.all(
      ids.map(async (id) => {
        try {
          const downloaded = await customOrderOperationsClient().customOrders.downloadFile({ fileId: id });

          return [id, downloaded] as const;
        } catch {
          // No admin-side logger exists: `@repo/observability` logs on the server only and the CMS ships no
          // browser log transport. The CMS operation logs its own failure there; the card prints the filename.
          return null;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      const next: Record<string, DownloadedFilePreview> = {};

      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      setFilePreviews(next);
    });

    return () => {
      active = false;
    };
  }, [previewIdsKey]);

  const downloadFile = (fileId: FileId) => {
    void run(
      async () => {
        triggerBrowserDownload(await customOrderOperationsClient().customOrders.downloadFile({ fileId }));
      },
      { place: filePlaces.download(fileId) },
    );
  };

  return (
    <PanelFrame className="custom-order-actions" refusal={refusal} retry={retry} state={state}>
      {(view) => (
        <CustomOrderPanelView
          blocked={blocked}
          busy={busy}
          dismiss={dismiss}
          filePreviews={filePreviews}
          isAdmin={isAdmin(user)}
          onDownloadFile={downloadFile}
          refusal={refusal}
          run={run}
          view={view}
        />
      )}
    </PanelFrame>
  );
};

/** Staff panel at the top of the custom-order form; renders nothing on the create form. */
export const CustomOrderActionsPanel = () => {
  const { id } = useDocumentInfo();

  if (id === undefined) return null;

  // Payload can go on to another order without a remount; its texts and refusals belong to that order alone.
  return <LoadedPanel customOrderId={id} key={id} />;
};
