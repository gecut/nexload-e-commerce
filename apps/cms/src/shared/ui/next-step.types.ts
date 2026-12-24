/** What an order page tells staff to do next: one sentence, at most one main button and one quiet line. */
export type NextStep<Action extends string> = {
  /** What an employee has to leave to an admin; an admin gets none. */
  followUp?: string;
  mainAction: Action | null;
  sentence: string;
};
