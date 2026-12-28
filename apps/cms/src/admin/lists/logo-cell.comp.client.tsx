"use client";

import type { DefaultCellComponentProps } from "payload";

import { DefaultCell, RenderDefaultCell, useListRelationships } from "@payloadcms/ui";
import { useEffect } from "react";

import { relationId } from "@/shared/lib/relation-id.util";
import { NO_VALUE } from "@/shared/lib/staff-format.util";

type LogoFile = { sizes?: { card?: { url?: null | string } }; url?: null | string };

type LogoImageProps = {
  /** Null while it loads, false when this person may not read it. */
  media: false | LogoFile | null | undefined;
};

/** Payload draws the square cut of a picture, which leaves the middle letters of a wide logo. This is the whole one. */
export function LogoImage({ media }: LogoImageProps) {
  if (media === null || media === undefined) return <span className="logo-cell" />;
  const url = media && (media.sizes?.card?.url ?? media.url);

  if (!url) return <span className="no-value">{NO_VALUE}</span>;

  // The name of the brand stands in the same row. The file is small already, so `next/image` has nothing to optimize.
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" className="logo-cell" src={url} />;
}

/** The logo of a brand. Payload loads the pictures of all rows in one request. */
export function LogoCell(props: DefaultCellComponentProps) {
  const { documents, getRelationships } = useListRelationships();
  const logo = props.cellData as null | number | undefined | { id: number };
  const id = logo ? relationId(logo) : null;

  useEffect(() => {
    if (id !== null) getRelationships([{ relationTo: "media", value: id }]);
  }, [getRelationships, id]);

  // Payload knows how a column that a person moved to the front opens the row.
  if (props.link) return <RenderDefaultCell clientProps={props} columnIndex={0} isLinkedColumn />;

  return id === null ? <DefaultCell {...props} /> : <LogoImage media={documents.media?.[id] as LogoImageProps["media"]} />;
}
