"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { PanelBlockedNote } from "@/shared/ui/panel-blocked-note.comp";

import { CustomOrderPlacements, type CustomOrderPlacementsProps, drawnFilePlaces } from "./_placements.comp";
import { FabricNeedSection } from "./fabric-need.comp";

export type DesignCardProps = Omit<CustomOrderPlacementsProps, "files" | "placements"> & {
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
  view: CustomOrderStaffView;
};

/**
 * What the workshop makes: colours, sizes, fabric, artwork and the note of the customer. The parent knows whether it
 * is open, because a refusal inside a closed card is not seen. The summary has the class of a card title, because it can take the focus by itself.
 */
export function DesignCard({ canReplaceFile, isOpen, onToggle, view, ...placements }: DesignCardProps) {
  const { configurationSnapshot: snapshot, files, notes, order } = view;

  return (
    <details
      className="panel-card"
      onToggle={(event) => {
        onToggle(event.currentTarget.open);
      }}
      open={isOpen}
    >
      <summary className="panel-card__title"><h2>کلاه و طرح</h2></summary>
      <div className="design-card__parts">
        {drawnFilePlaces(view, canReplaceFile).length > 0 && <PanelBlockedNote />}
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
