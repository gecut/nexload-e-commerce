import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import { formatNumber } from "@/shared/lib";
import { SectionHeader } from "@/shared/ui";

import { isLightColor } from "./_wizard-flow.util";

type SnapshotColor = CustomOrderDetail["configurationSnapshot"]["colors"][number];
type SnapshotSize = SnapshotColor["sizes"][number];

export type CustomOrderColorSizeTableProps = {
  colors: readonly SnapshotColor[];
};

function collectSizes(colors: readonly SnapshotColor[]) {
  const seen = new Map<string, { id: SnapshotSize["sizeId"]; title: string }>();

  for (const color of colors) {
    for (const size of color.sizes) {
      const key = String(size.sizeId);

      if (!seen.has(key)) seen.set(key, { id: size.sizeId, title: size.title });
    }
  }

  return [...seen.values()];
}

/** Matrix of ordered quantities per color and size (table on desktop, stacked cards on mobile). */
export function CustomOrderColorSizeTable({ colors }: CustomOrderColorSizeTableProps) {
  const sizes = collectSizes(colors);

  return (
    <section className="grid gap-4">
      <SectionHeader title="رنگ و سایز" />
      <div className="hidden overflow-x-auto md:block">
        <table className="type-body w-full">
          <caption className="sr-only">تعداد هر رنگ در هر سایز</caption>
          <thead>
            <tr className="type-label text-muted">
              <th className="pb-2 text-start font-semibold" scope="col">رنگ</th>
              {sizes.map((size) => (
                <th key={String(size.id)} className="pb-2 text-start font-semibold" scope="col">
                  {size.title}
                </th>
              ))}
              <th className="pb-2 text-end font-semibold" scope="col">جمع</th>
            </tr>
          </thead>
          <tbody>
            {colors.map((color) => (
              <tr key={color.code}>
                <th className="py-2 pe-3 text-start font-normal break-words" scope="row">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`size-3.5 shrink-0 rounded-full${isLightColor(color.hex) ? " swatch-light-edge" : ""}`}
                      style={{ backgroundColor: color.hex }}
                    />
                    <span>{color.title}</span>
                    {color.fullBolts ? (
                      <span className="type-caption text-event-soft-foreground">
                        (پارچهٔ کامل)
                      </span>
                    ) : null}
                  </span>
                </th>
                {sizes.map((size) => {
                  const qty = color.sizes.find((item) => String(item.sizeId) === String(size.id))?.quantity ?? 0;

                  return (
                    <td key={String(size.id)} className="py-2 pe-3 tabular-nums">
                      {formatNumber(qty)}
                    </td>
                  );
                })}
                <td className="py-2 text-end font-semibold tabular-nums">
                  {formatNumber(color.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 md:hidden">
        {colors.map((color) => (
          <div key={color.code} className="grid gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className="size-3.5 shrink-0 rounded-full"
                  style={{ backgroundColor: color.hex }}
                />
                {color.title}
              </span>
              <span className="type-caption text-muted tabular-nums">
                {formatNumber(color.quantity)} عدد
              </span>
            </div>
            <ul className="type-body grid gap-1 ps-5">
              {color.sizes.map((size) => (
                <li key={String(size.sizeId)} className="flex justify-between gap-3">
                  <span className="text-muted">{size.title}</span>
                  <span className="tabular-nums">{formatNumber(size.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
