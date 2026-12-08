/** Runs one staff operation of the panel: marks it busy, shows a refusal and reloads the view afterwards. */
export type RunCustomOrderOperation = (call: () => Promise<unknown>) => Promise<void>;
