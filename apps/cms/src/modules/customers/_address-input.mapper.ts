function recipientNames(
  receiverName: string,
  firstName?: string,
  lastName?: string,
) {
  if (firstName && lastName) return { firstName, lastName, };
  const [legacyFirstName, ...legacyLastName] = receiverName.trim().split(/\s+/u);

  return {
    firstName: firstName ?? legacyFirstName ?? "نامشخص",
    lastName: lastName ?? (legacyLastName.join(" ") || "نامشخص"),
  };
}

export function toAddressData(input: {
  addressLine?: string
  fullAddress?: string
  phone?: string | null
  plaque?: string
  recipientFirstName?: string
  recipientLastName?: string
  recipientPhone?: string | null
  receiverName?: string
  unit?: string | null
}) {
  const recipientPhone = input.recipientPhone ?? input.phone ?? undefined;
  const receiverName = input.receiverName ?? [
    input.recipientFirstName,
    input.recipientLastName
  ].filter(Boolean).join(" ");
  const names = recipientNames(
    receiverName || "نامشخص",
    input.recipientFirstName,
    input.recipientLastName,
  );

  return {
    ...(input.addressLine || input.fullAddress
      ? { addressLine: input.addressLine ?? input.fullAddress, }
      : {}),
    ...(input.plaque || input.fullAddress ? { plaque: input.plaque ?? "نامشخص", } : {}),
    ...(recipientPhone ? { recipientPhone, } : {}),
    ...(receiverName ? {
      recipientFirstName: names.firstName,
      recipientLastName: names.lastName,
    } : {}),
    ...(input.unit !== undefined ? { unit: input.unit, } : {}),
  };
}
