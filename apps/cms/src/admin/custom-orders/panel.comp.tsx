"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useDocumentInfo } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";
import { match } from "ts-pattern";

import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

import type { RunCustomOrderOperation } from "./_panel.types";

import { type DownloadedFilePreview, previewFileIds } from "./_file-preview.util";
import { customOrderOperationsClient } from "./_operations.adapter";
import { CustomOrderPanelView } from "./_panel-view.comp";

type CustomOrderId = CustomOrderStaffView["order"]["id"];
type FileId = CustomOrderStaffView["files"][number]["id"];

type ViewState = { kind: "failed" } | { kind: "loading" } | { kind: "ready"; view: CustomOrderStaffView };

/** The staff action in flight: none, one running, or the last one refused with its message. */
type ActionState = { status: "busy" } | { status: "idle" } | { message: string; status: "refused" };

async function readView(customOrderId: CustomOrderId): Promise<ViewState> {
  try {
    return {
      kind: "ready",
      view: await customOrderOperationsClient().customOrders.getStaffView({ customOrderId }),
    };
  } catch {
    // No admin-side logger exists: `@repo/observability` logs on the server only and the CMS ships no
    // browser log transport. The CMS operation logs its own failure there; the panel only shows the state.
    return { kind: "failed" };
  }
}

function refusalMessage(error: unknown): string {
  return isCMSOperationError(error) ? error.message : "انجام عملیات ناموفق بود.";
}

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
  const [state, setState] = useState<ViewState>({ kind: "loading" });
  const [action, setAction] = useState<ActionState>({ status: "idle" });
  const [filePreviews, setFilePreviews] = useState<Record<string, DownloadedFilePreview>>({});

  useEffect(() => {
    let active = true;

    void readView(customOrderId).then((next) => {
      if (active) setState(next);
    });

    return () => {
      active = false;
    };
  }, [customOrderId]);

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

  const reload = useCallback(async () => {
    setState(await readView(customOrderId));
  }, [customOrderId]);

  const run: RunCustomOrderOperation = async (call) => {
    setAction({ status: "busy" });
    let next: ActionState = { status: "idle" };

    try {
      await call();
    } catch (error) {
      next = { message: refusalMessage(error), status: "refused" };
    }
    await reload();
    setAction(next);
  };

  const downloadFile = async (fileId: FileId) => {
    setAction({ status: "busy" });
    try {
      const downloaded = await customOrderOperationsClient().customOrders.downloadFile({ fileId });

      triggerBrowserDownload(downloaded);
      setAction({ status: "idle" });
    } catch (error) {
      setAction({ message: refusalMessage(error), status: "refused" });
    }
  };

  return (
    <div className="field-type custom-order-actions">
      <h3>مدیریت سفارش اختصاصی</h3>
      {match(state)
        .with({ kind: "loading" }, () => <p>در حال دریافت…</p>)
        .with({ kind: "failed" }, () => <p role="alert">دریافت اطلاعات سفارش اختصاصی ناموفق بود.</p>)
        .with({ kind: "ready" }, ({ view }) => (
          <CustomOrderPanelView
            busy={action.status === "busy"}
            filePreviews={filePreviews}
            onDownloadFile={downloadFile}
            refusal={action.status === "refused" ? action.message : null}
            run={run}
            view={view}
          />
        ))
        .exhaustive()}
    </div>
  );
};

/** Staff panel at the top of the custom-order form; renders nothing on the create form. */
export const CustomOrderActionsPanel = () => {
  const { id } = useDocumentInfo();

  if (id === undefined) return null;

  return <LoadedPanel customOrderId={id} />;
};
