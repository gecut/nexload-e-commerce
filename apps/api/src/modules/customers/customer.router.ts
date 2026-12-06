import type { ApiAuthContext } from "@/shared/lib";

import { setCustomerSession } from "@/modules/auth";
import { cms, customerCmsOptions, protectedProcedures } from "@/shared/lib";

async function saveProfileName (
  context: ApiAuthContext,
  input: { firstName: string; lastName: string }
) {
  const result = await cms.operations.customers.completeProfile(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  );
  // The spread keeps sessionVersion: renaming must not end the customer's sessions.
  setCustomerSession(
    context, {
      ...context.session,
      displayName: result.fullName,
      profileComplete: true,
    }
  );

  return result;
}

export const customerRouter = {
  completeProfile: protectedProcedures.customers.completeProfile.handler(({ context, input, }) => saveProfileName(
    context, input
  )),
  createAddress: protectedProcedures.customers.createAddress.handler(({ context, input, }) => cms.operations.customers.createAddress(
    { customer: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  listAddresses: protectedProcedures.customers.listAddresses.handler(({ context, }) => cms.operations.customers.listAddresses(
    { customerId: context.session.userId, }, customerCmsOptions(context)
  )),
  removeAddress: protectedProcedures.customers.removeAddress.handler(({ context, input, }) => cms.operations.customers.removeAddress(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  setDefaultAddress: protectedProcedures.customers.setDefaultAddress.handler(({ context, input, }) => cms.operations.customers.setDefaultAddress(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  updateAddress: protectedProcedures.customers.updateAddress.handler(({ context, input, }) => {
    const { addressId, ...data } = input;

    return cms.operations.customers.updateAddress(
      { addressId, customerId: context.session.userId, data, }, customerCmsOptions(context)
    );
  }),
  updateProfile: protectedProcedures.customers.updateProfile.handler(({ context, input, }) => saveProfileName(
    context, input
  )),
};
