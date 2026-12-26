"use client";

import type { DefaultCellComponentProps } from "payload";

import { useListRelationships } from "@payloadcms/ui";
import { useEffect } from "react";

import { relationId } from "@/shared/lib/relation-id.util";
import { formatStaffMobile, NO_VALUE } from "@/shared/lib/staff-format.util";

import { TextCell } from "./_text-cell.comp";

/** The mobile of a customer. Payload loads the customers of all rows in one request. */
export function CustomerCell(props: DefaultCellComponentProps) {
  const { documents, getRelationships } = useListRelationships();
  const customer = props.cellData as null | number | undefined | { id: number };
  const id = customer ? relationId(customer) : null;

  useEffect(() => {
    if (id !== null) getRelationships([{ relationTo: "customers", value: id }]);
  }, [getRelationships, id]);

  // Null while it loads, false when this person may not read it.
  const loaded = id === null ? undefined : documents.customers?.[id];
  const mobile: unknown = loaded && "phone" in loaded ? loaded.phone : undefined;

  return (
    <div dir="ltr">
      <TextCell {...props} className="ltr-field" text={typeof mobile === "string" ? formatStaffMobile(mobile) : NO_VALUE} />
    </div>
  );
}
