"use client";

import { useRouter } from "next/navigation";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";
import { useAddressParam } from "@/shared/lib/client";

import { useNewCustomerName } from "./_new-customer-name.feature.client";

/** The page that asks a new customer for the name, and then goes to the return address or the profile. */
export function useCompleteProfileForm() {
  const router = useRouter();
  const returnUrl = getSafeReturnUrl(useAddressParam(authReturnParam));

  return useNewCustomerName({
    onSaved: () => {
      // Before the navigation: the router may keep «complete your profile first» for this address.
      router.refresh();
      router.push(returnUrl ?? "/profile");
    },
  });
}
