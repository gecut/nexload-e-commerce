/** What a run writes. Each level includes the ones before it. */
export const seedLevels = ["essential", "catalog", "demo"] as const;

export type SeedLevel = (typeof seedLevels)[number];

/** The level named on the command line. No name means the demo shop; a wrong name is an error, not the demo shop. */
export function parseSeedLevel(args: readonly string[]): SeedLevel {
  const names = args.filter((argument) => argument !== "--");
  const [name] = names;

  if (names.length > 1) throw new Error("Name one level only.");
  if (name === undefined) return "demo";
  const level = seedLevels.find((candidate) => candidate === name);

  if (!level) throw new Error(`Unknown seed level "${name}". The levels are: ${seedLevels.join(", ")}.`);

  return level;
}

/** Whether a run of `level` also writes `part`. */
export function includesLevel(level: SeedLevel, part: SeedLevel): boolean {
  return seedLevels.indexOf(level) >= seedLevels.indexOf(part);
}

/**
 * Why this level must not run here, or null. Demo customers and orders never enter a real shop; `demo/guard.ts` looks
 * at the database too, because a shell without NODE_ENV can point at one.
 */
export function seedRefusal(level: SeedLevel, nodeEnv: string | undefined): string | null {
  if (level !== "demo" || nodeEnv !== "production") return null;

  return "The demo seed never runs in production. Use the level essential or catalog.";
}
