import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import { buttonVariants } from "@heroui/styles";
import { Download as DownloadIcon } from "@solar-icons/react-perf/category/arrows-action/Linear";

import { SectionHeader } from "@/shared/ui";

type SnapshotPlacement = CustomOrderDetail["configurationSnapshot"]["placements"][number];
type OrderFile = CustomOrderDetail["files"][number];

export type CustomOrderPlacementsProps = {
  /** The public API origin and path the browser downloads artwork from, e.g. `https://api.example.com/rpc`. */
  downloadBaseUrl: string;
  files: readonly OrderFile[];
  placements: readonly SnapshotPlacement[];
};

function artworkDownloadUrl(downloadBaseUrl: string, fileId: OrderFile["id"]): string {
  return `${downloadBaseUrl.replace(/\/$/, "")}/custom-orders/files/${encodeURIComponent(String(fileId))}`;
}

/** Active artwork file per placement; placements without an active file show «فایلی ثبت نشده». */
export function CustomOrderPlacements({ downloadBaseUrl, files, placements }: CustomOrderPlacementsProps) {
  return (
    <section className="grid gap-4">
      <SectionHeader title="فایل‌های طرح" />
      {placements.length === 0 ? (
        <p className="type-body text-muted">بدون تزئین</p>
      ) : (
        <ul className="grid gap-3">
          {placements.map((placement) => {
            const file = files.find(
              (entry) => entry.active && entry.placementCode === placement.code,
            );

            return (
              <li
                key={placement.code}
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold break-words">{placement.title}</p>
                  <p className="type-caption text-muted break-words">{placement.methodTitle}</p>
                </div>
                {file ? (
                  <a
                    className={buttonVariants({ size: "md", variant: "secondary" })}
                    download
                    href={artworkDownloadUrl(downloadBaseUrl, file.id)}
                    rel="noopener noreferrer"
                  >
                    <DownloadIcon aria-hidden="true" className="size-4" />
                    دانلود فایل
                  </a>
                ) : (
                  <span className="type-caption text-muted">فایلی ثبت نشده</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
