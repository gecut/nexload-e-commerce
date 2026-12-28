"use client";

import { orderReturnBounds } from "@repo/contracts/return-labels";

import { fitPhoto } from "./_return-photo.util";

const JPEG_QUALITY = 0.85;

async function drawAsJpeg(file: File): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const size = fitPhoto(bitmap);

  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");

  if (!context) return null;
  // A JPEG has no transparency: without a ground, the clear parts of a PNG turn black.
  context.fillStyle = "white";
  context.fillRect(0, 0, size.width, size.height);
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  return new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
}

/**
 * The photo as a JPEG of a sensible size, or null when the browser cannot read the file as an image. Drawing it again
 * proves that it is a photo whatever its name says, turns a phone's own format into one the API takes, and leaves the
 * place and time that a camera writes into the file behind.
 */
export async function prepareReturnPhoto(file: File): Promise<File | null> {
  try {
    const photo = await drawAsJpeg(file);

    if (!photo || photo.size > orderReturnBounds.photoBytes) return null;

    return new File([photo], "photo.jpg", { type: photo.type });
  } catch {
    // Not an image, or a format this browser cannot open: the customer reads that the file was not added.
    return null;
  }
}
