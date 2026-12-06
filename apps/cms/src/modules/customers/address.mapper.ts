import type { Address } from "../../generated/payload-types";

/** A stored address as the address and checkout operations return it. */
export function toAddress(address: Address) {
  const receiverName = `${address.recipientFirstName} ${address.recipientLastName}`.trim();
  const fullAddress = [
    address.addressLine,
    `پلاک ${address.plaque}`,
    address.unit ? `واحد ${address.unit}` : null
  ].filter(Boolean).join("، ");

  return {
    addressLine: address.addressLine,
    city: address.city,
    fullAddress,
    id: address.id,
    isDefault: address.isDefault ?? false,
    label: address.label ?? null,
    phone: address.recipientPhone,
    plaque: address.plaque,
    postalCode: address.postalCode,
    province: address.province,
    receiverName,
    recipientFirstName: address.recipientFirstName,
    recipientLastName: address.recipientLastName,
    recipientPhone: address.recipientPhone,
    unit: address.unit ?? null,
  };
}
