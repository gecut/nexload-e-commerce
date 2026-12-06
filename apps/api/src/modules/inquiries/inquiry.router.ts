import {
  cms,
  consumeRateLimit,
  phoneRateKey,
  publicProcedures,
  requestClientIdentity
} from "@/shared/lib";

export const inquiryRouter = {
  submitContact: publicProcedures.inquiries.submitContact.handler(({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `contact-client:${identity}`, 10, 60 * 60_000
    ) || !consumeRateLimit(
      `contact-inquiry:${identity}:${phoneRateKey(input.phone)}`, 5, 60 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }

    return cms.operations.inquiries.submitContact(input);
  }),
  submitSupplierApplication: publicProcedures.inquiries.submitSupplierApplication.handler(({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `supplier-client:${identity}`, 5, 24 * 60 * 60_000
    ) || !consumeRateLimit(
      `supplier-inquiry:${identity}:${phoneRateKey(input.phone)}`, 3, 24 * 60 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }

    return cms.operations.inquiries.submitSupplierApplication(input);
  }),
};
