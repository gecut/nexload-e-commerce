export type NoticeTone = "danger" | "info" | "success" | "warning";

/** What a feature tells the visitor, for the look to show in its own way. */
export type Notice = { text: string; tone: NoticeTone };
