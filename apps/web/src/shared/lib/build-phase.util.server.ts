import "server-only";
import { connection } from "next/server";

/** True while `next build` renders pages. The build reaches no CMS, so this is the only time a neutral fallback is right. */
export function isProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

/**
 * Leaves what follows out of the pages of the image. For content that has no neutral form: the first visitor of the image
 * gets the frame and then the real content, and from then on the page is stored complete.
 */
export async function skipInBuild(): Promise<void> {
  if (isProductionBuild()) await connection();
}
