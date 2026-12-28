import type { StaffReturnView } from "@repo/contracts/cms";

import { useEffect, useState } from "react";

import { readReturnPhoto } from "./_operations.adapter";

type PhotoIds = StaffReturnView["request"]["photoIds"];

/** The address of each photo by its id: missing while it loads, and null when it could not be read. */
export type ReturnPhotoUrls = Partial<Record<string, string | null>>;

/** Reads the photos of a request one by one, and gives their memory back when the panel goes. */
export function useReturnPhotos(photoIds: PhotoIds): ReturnPhotoUrls {
  const [urls, setUrls] = useState<ReturnPhotoUrls>({});
  // The view is read again after each deed, with a new list of the same ids.
  const idsKey = photoIds.join(",");

  useEffect(() => {
    if (idsKey === "") return;
    const opened: string[] = [];
    let isGone = false;

    const load = async (photoId: string) => {
      let url: string | null = null;

      try {
        url = await readReturnPhoto({ photoId });
      } catch {
        // The browser has no log transport, and the CMS logs its own failure. The panel says that the photo is missing.
      }
      if (isGone) {
        if (url !== null) URL.revokeObjectURL(url);

        return;
      }
      if (url !== null) opened.push(url);
      setUrls((current) => ({ ...current, [photoId]: url }));
    };

    for (const photoId of idsKey.split(",")) void load(photoId);

    return () => {
      isGone = true;
      for (const url of opened) URL.revokeObjectURL(url);
      setUrls({});
    };
  }, [idsKey]);

  return urls;
}
