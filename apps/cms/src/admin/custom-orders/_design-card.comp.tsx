"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { CustomOrderPlacements, type CustomOrderPlacementsProps } from "./_placements.comp";
import { FabricNeedSection } from "./fabric-need.comp";

export type DesignCardProps = Omit<CustomOrderPlacementsProps, "files" | "placements"> & { view: CustomOrderStaffView };

/**
 * What the workshop makes: colours, sizes, fabric, artwork and the note of the customer. It stands open while a file
 * may still be replaced. The summary has the class of a card title, because it can take the focus by itself.
 */
export function DesignCard({ canReplaceFile, view, ...placements }: DesignCardProps) {
  const { configurationSnapshot: snapshot, files, notes, order } = view;

  return (
    <details className="panel-card" open={canReplaceFile}>
      <summary className="panel-card__title"><h2>کلاه و طرح</h2></summary>
      <div className="design-card__parts">
        <FabricNeedSection snapshot={snapshot} totalQuantity={order.totalQuantity} />
        <CustomOrderPlacements
          {...placements}
          canReplaceFile={canReplaceFile}
          files={files}
          placements={snapshot.placements}
        />
        {notes && (
          <section>
            <h3 className="panel-card__subtitle">یادداشت مشتری</h3>
            <p className="design-card__note">{notes}</p>
          </section>
        )}
      </div>
    </details>
  );
}
