type CustomerProfile = {
  firstName?: string | null
  lastName?: string | null
};

export function isCustomerProfileComplete(profile: CustomerProfile): boolean {
  return Boolean(profile.firstName?.trim() && profile.lastName?.trim());
}
