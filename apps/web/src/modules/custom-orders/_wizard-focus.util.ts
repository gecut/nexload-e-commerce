import { match } from "ts-pattern";

/** Where the wizard moves the visitor after a press: the new step, the first error, or the sign-in and address part. */
export type WizardFocusTarget = "account" | "heading" | "invalid";

const focusableSelector = "input:not([type=hidden]), textarea, button";

type FocusNode = Pick<HTMLElement, "focus" | "getClientRects">;

/**
 * Moves focus to the first control inside a field block marked invalid that is on screen (the matrix
 * has a table from md and blocks below it). A block whose controls cannot take focus takes it itself.
 */
export function focusFirstInvalidBlock(root: Pick<ParentNode, "querySelectorAll"> | null): boolean {
  const candidates: Iterable<FocusNode> = root?.querySelectorAll<HTMLElement>(
    `[data-invalid-field] :is(${focusableSelector})`,
  ) ?? [];

  for (const candidate of candidates) {
    if (candidate.getClientRects().length === 0) continue;
    candidate.focus({ preventScroll: true });

    return true;
  }

  for (const block of root?.querySelectorAll<HTMLElement>("[data-invalid-field]") ?? []) {
    if (block.getClientRects().length === 0) continue;
    block.tabIndex = -1;
    block.focus({ preventScroll: true });

    return true;
  }

  return false;
}

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * Brings the target into view and gives it focus, after the render that showed it. The step card
 * and the account block carry `lg:scroll-mt-header`, so the fixed header never covers them; below lg
 * they scroll inside the app shell's step body, under no header, and keep a small `scroll-mt-3` gap.
 */
export function revealWizardTarget(
  target: WizardFocusTarget,
  nodes: { account: HTMLElement | null; card: HTMLElement | null; heading: HTMLElement | null },
): void {
  const behavior = scrollBehavior();

  match(target)
    .with("heading", () => {
      nodes.card?.scrollIntoView({ behavior, block: "start" });
      nodes.heading?.focus({ preventScroll: true });
    })
    .with("invalid", () => {
      if (!focusFirstInvalidBlock(nodes.card)) return;
      document.activeElement?.closest("[data-invalid-field]")?.scrollIntoView({ behavior, block: "center" });
    })
    .with("account", () => {
      const field = nodes.account?.querySelector<HTMLElement>(focusableSelector) ?? nodes.account;

      field?.focus({ preventScroll: true });
      nodes.account?.scrollIntoView({ behavior, block: "start" });
    })
    .exhaustive();
}
