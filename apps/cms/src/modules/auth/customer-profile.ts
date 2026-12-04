type CustomerProfile = {
  firstName?: string | null
  lastName?: string | null
};

export function isCustomerProfileComplete(profile: CustomerProfile): boolean {
  return Boolean(profile.firstName?.trim() && profile.lastName?.trim());
}

export function customerDisplayName(customer: CustomerProfile): string | null {
  const displayName = [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim();

  return displayName || null;
}
