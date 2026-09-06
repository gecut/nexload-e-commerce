## Graphify and Caveman

This project keeps its shared knowledge graph in `graphify-out/` and project skills in `.agents/skills/`.

- For discovery, dependency tracing, architecture, and impact analysis, start with a budget-limited `graphify query`, `graphify path`, or `graphify explain` when the graph exists.
- Always inspect the relevant source directly before changing code or confirming runtime behavior. Use this sequence: Graphify, targeted source inspection, implementation, validation.
- Run `pnpm graphify:build` after meaningful symbol, import, dependency, file, or module-boundary changes. Do not refresh the graph for text-only changes.
- Treat Graphify and Caveman as optional aids. If either is unavailable, stale, or insufficient, fall back to targeted `rg` and source inspection.
- Keep normal agent output concise. Remove filler and redundant narration, but preserve code, commands, identifiers, API names, exact errors, and safety details exactly.
- Load the full Caveman skill only for `/caveman` or an explicit Caveman level request.
