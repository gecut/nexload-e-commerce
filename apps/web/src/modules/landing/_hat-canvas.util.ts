export function drawHatFrame(
  context: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  pixelWidth: number,
  pixelHeight: number,
) {
  if (
    pixelWidth === 0 ||
    pixelHeight === 0 ||
    bitmap.width === 0 ||
    bitmap.height === 0
  ) {
    return;
  }

  const scale = Math.min(
    pixelWidth / bitmap.width,
    pixelHeight / bitmap.height,
  );

  const targetWidth = bitmap.width * scale;
  const targetHeight = bitmap.height * scale;

  const x = (pixelWidth - targetWidth) / 2;
  const y = (pixelHeight - targetHeight) / 2;

  context.clearRect(0, 0, pixelWidth, pixelHeight);

  context.drawImage(bitmap, x, y, targetWidth, targetHeight);
}

export function closestHatFrame(
  frames: Map<number, ImageBitmap>,
  currentFrame: number,
) {
  const exact = frames.get(currentFrame);

  if (exact) {
    return exact;
  }

  let closestBitmap: ImageBitmap | undefined;
  let closestDistance = Number.POSITIVE_INFINITY;

  for (const [index, bitmap] of frames) {
    const distance = Math.abs(index - currentFrame);

    if (distance >= closestDistance) {
      continue;
    }

    closestDistance = distance;
    closestBitmap = bitmap;
  }

  return closestBitmap;
}
