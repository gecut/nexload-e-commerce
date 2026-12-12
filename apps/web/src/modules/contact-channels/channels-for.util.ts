import type {
  ContactChannel,
  ContactChannelPlacement,
} from "./contact-channel.types";

/** The channels ticked for one placement, in the order staff arranged them. */
export function channelsFor(
  channels: readonly ContactChannel[],
  placement: ContactChannelPlacement,
): ContactChannel[] {
  return channels.filter((channel) => channel.placements.includes(placement));
}
