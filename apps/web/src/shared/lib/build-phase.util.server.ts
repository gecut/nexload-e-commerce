import "server-only";

/** True while `next build` renders pages. The build reaches no CMS, so this is the only time a neutral fallback is right. */
export function isProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}
