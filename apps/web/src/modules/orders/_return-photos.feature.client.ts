"use client";

import { orderReturnBounds } from "@repo/contracts/return-labels";
import { useEffect, useRef, useState } from "react";

import type { ReturnPhoto, ReturnPhotos } from "./_return.types";

import { prepareReturnPhoto } from "./_return-photo.adapter.client";
import { photosToAdd } from "./_return-photo.util";

/**
 * The photos of one request. They are prepared one after another as they are picked, so a phone never holds three large
 * photos in memory and the send itself starts at once. The preview URLs are released with their photo or the form.
 */
export function useReturnPhotos(): ReturnPhotos {
  const [photos, setPhotos] = useState<ReturnPhoto[]>([]);
  const [error, setError] = useState<null | string>(null);
  const lastId = useRef(0);
  const previewUrls = useRef(new Map<number, string>());
  const queue = useRef(Promise.resolve());
  const removed = useRef(new Set<number>());

  useEffect(() => {
    const urls = previewUrls.current;

    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
    };
  }, []);

  async function prepare(id: number, source: File) {
    if (removed.current.has(id)) return;
    const file = await prepareReturnPhoto(source);

    if (removed.current.has(id)) return;
    if (!file) {
      setPhotos((current) => current.filter((photo) => photo.id !== id));
      setError("این فایل باز نشد. یک عکس JPEG، PNG یا WebP انتخاب کنید.");

      return;
    }
    const previewUrl = URL.createObjectURL(file);

    previewUrls.current.set(id, previewUrl);
    setPhotos((current) =>
      current.map((photo) =>
        photo.id === id ? { id, ready: { file, previewUrl } } : photo,
      ),
    );
  }

  function add(picked: readonly File[]) {
    const { error: leftOut, files } = photosToAdd(photos.length, picked);
    const added = files.map((file) => {
      lastId.current += 1;

      return { file, id: lastId.current };
    });

    setError(leftOut);
    setPhotos((current) => [
      ...current,
      ...added.map(({ id }) => ({ id, ready: null })),
    ]);
    for (const { file, id } of added)
      queue.current = queue.current.then(() => prepare(id, file));
  }

  function remove(id: number) {
    const url = previewUrls.current.get(id);

    removed.current.add(id);
    if (url) URL.revokeObjectURL(url);
    previewUrls.current.delete(id);
    setError(null);
    setPhotos((current) => current.filter((photo) => photo.id !== id));
  }

  return {
    add,
    canAdd: photos.length < orderReturnBounds.photos,
    notice: error ? { text: error, tone: "danger" } : null,
    photos,
    remove,
  };
}
