import type { PayloadRequest } from "payload";

/**
 * A new request for one read of a global. The cards share the request of the page at the same time, and Payload writes
 * to the request it gets.
 */
export const ownRequest = ({ payload, user }: PayloadRequest) => ({ payload, user }) as PayloadRequest;
