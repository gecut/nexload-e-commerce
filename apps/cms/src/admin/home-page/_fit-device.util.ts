export type Box = { height: number; width: number };

/** How a whole device is shown in the window: the size it takes there, and how much its page shrinks. Null while closed. */
export function fitDevice(pane: Box, device: Box): { size: Box; zoom: number } | null {
  if (pane.height <= 0 || pane.width <= 0) return null;
  const zoom = Math.min(1, pane.width / device.width, pane.height / device.height);

  return { size: { height: device.height * zoom, width: device.width * zoom }, zoom };
}
