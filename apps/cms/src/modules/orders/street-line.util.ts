/** The street line of an address: the street, the plaque and, when there is one, the unit. */
export function streetLine(address: { addressLine: string; plaque: string; unit?: string | null }): string {
  return [
    address.addressLine,
    `پلاک ${address.plaque}`,
    address.unit ? `واحد ${address.unit}` : null,
  ].filter(Boolean).join("، ");
}
