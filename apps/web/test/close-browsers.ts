// "bun:test" is loaded through a variable so the tsconfig needs no Bun types. Only its `afterEach` holds for every file.
const bunTest = "bun:test";
const { afterEach } = await import(bunTest) as { afterEach: (run: () => Promise<void>) => void };

/** The browsers of `runFeature` that no test has closed yet. */
export const leftOpen = new Set<() => Promise<void>>();

// Loaded before every test file (`bunfig.toml`): a failed test never reaches its `close`, and its browser would stay for the
// tests of other files.
afterEach(async () => {
  for (const close of leftOpen) await close();
});
