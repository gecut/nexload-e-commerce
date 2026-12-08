"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useDocumentInfo } from "@payloadcms/ui";
import { useCallback, useEffect, useState } from "react";
import { match } from "ts-pattern";

import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { customOrderOperationsClient } from "./_operations.adapter";
import { CustomOrderPanelView, type RunCustomOrderOperation } from "./_panel-view.comp";
import { type DownloadedFilePreview } from "./print-card.comp";

type CustomOrderId = string | number;
type FileId = CustomOrderStaffView["files"][number]["id"];

type ViewState = { kind: "failed" } | { kind: "loading" } | { kind: "ready"; view: CustomOrderStaffView };

async function readView(customOrderId: CustomOrderId): Promise<ViewState> {
  try {
    return {
      kind: "ready",
      view: await customOrderOperationsClient().customOrders.getStaffView({ customOrderId }),
    };
  } catch {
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
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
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

  const activeFileIdsKey = state.kind === "ready"
    ? state.view.files.filter((file) => file.active).map((file) => String(file.id))
      .join(",")
    : "";

  useEffect(() => {
    if (activeFileIdsKey === "") return;
    let active = true;
    const ids = activeFileIdsKey.split(",");

    void Promise.all(
      ids.map(async (id) => {
        try {
          const downloaded = await customOrderOperationsClient().customOrders.downloadFile({ fileId: id });

          return [id, downloaded] as const;
        } catch {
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
  }, [activeFileIdsKey]);

  const reload = useCallback(async () => {
    setState(await readView(customOrderId));
  }, [customOrderId]);

  const run: RunCustomOrderOperation = async (call) => {
    setBusy(true);
    setRefusal(null);
    try {
      await call();
    } catch (error) {
      setRefusal(refusalMessage(error));
    }
    await reload();
    setBusy(false);
  };

  const downloadFile = async (fileId: FileId) => {
    setBusy(true);
    setRefusal(null);
    try {
      const downloaded = await customOrderOperationsClient().customOrders.downloadFile({ fileId });

      triggerBrowserDownload(downloaded);
    } catch (error) {
      setRefusal(refusalMessage(error));
    }
    setBusy(false);
  };

  return (
    <div className="field-type custom-order-actions">
      <h3>مدیریت سفارش اختصاصی</h3>
      {match(state)
        .with({ kind: "loading" }, () => <p>در حال دریافت…</p>)
        .with({ kind: "failed" }, () => <p role="alert">دریافت اطلاعات سفارش اختصاصی ناموفق بود.</p>)
        .with({ kind: "ready" }, ({ view }) => (
          <CustomOrderPanelView
            busy={busy}
            customOrderId={customOrderId}
            filePreviews={filePreviews}
            onDownloadFile={downloadFile}
            refusal={refusal}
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
