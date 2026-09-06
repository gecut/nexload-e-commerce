export const cartUpdatedEvent = "kolahatbox:cart-updated";

export function announceCartUpdated(): void {
  window.dispatchEvent(new Event(cartUpdatedEvent));
}
