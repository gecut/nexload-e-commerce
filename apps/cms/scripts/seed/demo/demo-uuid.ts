import { createHash } from "node:crypto";

/**
 * The key that a browser would make up for this request, always the same one for the same name. A later run finds the
 * row of the demo by it.
 */
export function demoUuid(name: string): string {
  const hash = createHash("sha256").update(`demo:${name}`).digest("hex");

  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}
