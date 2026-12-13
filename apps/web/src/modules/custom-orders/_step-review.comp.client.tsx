"use client";

import type { ReactNode } from "react";

import { formatNumber } from "@/shared/lib";
import { Ltr, TextButton } from "@/shared/ui";

import type { ArtworkPick, CustomOrderCatalog, WizardDraft, WizardStage } from "./_wizard-state.util";

import { CustomOrderReviewAccount, type CustomOrderReviewAccountProps } from "./_review-account.comp.client";
import { colorTotal } from "./_wizard-flow.util";

export type CustomOrderStepReviewProps = CustomOrderReviewAccountProps & {
  catalog: CustomOrderCatalog;
  draft: WizardDraft;
  files: Record<string, ArtworkPick>;
  onEdit: (stage: WizardStage) => void;
};

type BlockProps = { children: ReactNode; onEdit: () => void; title: string };

function Block({ children, onEdit, title }: BlockProps) {
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <TextButton className="text-accent min-h-control-sm cursor-pointer font-semibold" onPress={onEdit} type="button">
          ویرایش
        </TextButton>
      </div>
      {children}
    </div>
  );
}

/** Step 4: the order read back, then sign-in or address, shipping and the deposit payment. */
export function CustomOrderStepReview(props: CustomOrderStepReviewProps) {
  const { catalog, draft, files, onEdit } = props;
  const model = catalog.models.find((item) => item.id === draft.modelId);
  const fabric = catalog.fabrics.find((item) => item.id === draft.fabricId);
  // Only the chosen sizes, in the model's order: a column of zeros reads as a mistake.
  const sizes = (model?.allowedSizeIds ?? [])
    .filter((id) => draft.sizeIds.includes(Number(id)))
    .flatMap((id) => catalog.sizes.filter((size) => size.id === id));

  return (
    <div className="grid gap-10">
      <div className="grid gap-8">
        <Block onEdit={() => onEdit("base")} title="کلاه">
          <p className="break-words">{model?.title}</p>
          <p className="text-muted break-words">
            {fabric?.title} — {formatNumber(draft.totalQuantity)} عدد
          </p>
        </Block>
        <Block onEdit={() => onEdit("matrix")} title="رنگ و سایز">
          <div className="overflow-x-auto">
            <table className="type-body w-full">
              <caption className="sr-only">تعداد هر رنگ در هر سایز</caption>
              <thead>
                <tr className="type-label text-muted">
                  <th className="pb-2 text-start font-semibold" scope="col">رنگ</th>
                  {sizes.map((size) => (
                    <th key={String(size.id)} className="pb-2 text-start font-semibold" scope="col">{size.title}</th>
                  ))}
                  <th className="pb-2 text-end font-semibold" scope="col">جمع</th>
                </tr>
              </thead>
              <tbody>
                {draft.colors.map((entry) => (
                  <tr key={entry.code}>
                    <th className="py-1 pe-3 text-start font-normal break-words" scope="row">
                      {fabric?.colors.find((color) => color.code === entry.code)?.title ?? entry.code}
                    </th>
                    {sizes.map((size) => (
                      <td key={String(size.id)} className="py-1 pe-3 tabular-nums">
                        {formatNumber(entry.sizes[Number(size.id)] ?? 0)}
                      </td>
                    ))}
                    <td className="py-1 text-end font-semibold tabular-nums">{formatNumber(colorTotal(entry.sizes))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Block>
        <Block onEdit={() => onEdit("placements")} title="طرح">
          {draft.placements.length === 0 ? (
            <p>بدون طرح</p>
          ) : (
            <ul className="grid gap-2">
              {draft.placements.map((placement) => (
                <li key={placement.code} className="break-words">
                  <span className="font-semibold">
                    {model?.placements.find((item) => item.code === placement.code)?.title}
                  </span>
                  {" — "}
                  {catalog.decorationMethods.find((method) => method.id === placement.methodId)?.title}
                  {files[placement.code] ? (
                    <span className="text-muted block break-all">
                      <Ltr>{files[placement.code]?.file.name}</Ltr>
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Block>
        <Block onEdit={() => onEdit("placements")} title="توضیح برای کارگاه">
          {draft.notes.trim() === "" ? (
            <p className="text-muted">توضیحی ننوشته‌اید.</p>
          ) : (
            <p className="break-words whitespace-pre-line">{draft.notes}</p>
          )}
        </Block>
      </div>
      {/* The pay press moves here when sign-in, an address or a shipping method is still missing. */}
      <div className="scroll-mt-3 lg:scroll-mt-header outline-none" id="custom-order-account" tabIndex={-1}>
        <CustomOrderReviewAccount {...props} />
      </div>
    </div>
  );
}
