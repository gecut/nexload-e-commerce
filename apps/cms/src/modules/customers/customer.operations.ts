import { type cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type { Address } from "../../generated/payload-types";

import { customerDisplayName, isCustomerProfileComplete } from "../auth/customer-profile";
import { requireCustomer } from "../customer-assertion";

type CustomerHandlers = CMSOperationHandlers<typeof cmsOperations>["customers"];

function toAddress(address: Address) {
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

function addressData(input: {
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

export const customerHandlers: CustomerHandlers = {
  async completeProfile({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const customer = await req.payload.update({
      collection: "customers",
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
      },
      id: input.customerId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return {
      customerId: customer.id,
      fullName: `${input.firstName} ${input.lastName}`.trim(),
    };
  },

  async getSessionProfile({ errors, input, req, }) {
    const customer = await requireCustomer(req, errors, input.customerId);

    return {
      displayName: customerDisplayName(customer),
      phone: customer.phone,
      profileComplete: isCustomerProfileComplete(customer),
      userId: customer.id,
    };
  },

  async createAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customer);
    const mapped = addressData(input);

    if (
      !mapped.addressLine
      || !mapped.plaque
      || !mapped.recipientFirstName
      || !mapped.recipientLastName
      || !mapped.recipientPhone
      || !input.postalCode
    ) {
      throw errors.BAD_REQUEST();
    }
    const address = await req.payload.create({
      collection: "addresses",
      data: {
        ...mapped,
        addressLine: mapped.addressLine,
        city: input.city,
        customer: Number(input.customer),
        label: input.label,
        plaque: mapped.plaque,
        postalCode: input.postalCode,
        province: input.province,
        recipientFirstName: mapped.recipientFirstName,
        recipientLastName: mapped.recipientLastName,
        recipientPhone: mapped.recipientPhone,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    return toAddress(address);
  },

  async listAddresses({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const result = await req.payload.find({
      collection: "addresses",
      depth: 0,
      limit: 100,
      overrideAccess: false,
      req,
      sort: "-isDefault",
      where: { customer: { equals: input.customerId, }, },
    });

    return result.docs.map(toAddress);
  },

  async removeAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const address = await req.payload.findByID({
      collection: "addresses",
      depth: 0,
      id: input.addressId,
      overrideAccess: false,
      req,
    });
    const customerId = typeof address.customer === "number"
      ? address.customer
      : address.customer.id;

    if (String(customerId) !== String(input.customerId)) throw errors.FORBIDDEN();

    await req.payload.delete({
      collection: "addresses",
      id: input.addressId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return { removed: true, };
  },

  async setDefaultAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const started = await initTransaction(req);

    try {
      const target = await req.payload.findByID({
        collection: "addresses",
        depth: 0,
        id: input.addressId,
        overrideAccess: false,
        req,
      });
      const customerId = typeof target.customer === "number"
        ? target.customer
        : target.customer.id;

      if (String(customerId) !== String(input.customerId)) throw errors.FORBIDDEN();

      await req.payload.update({
        collection: "addresses",
        data: { isDefault: false, },
        overrideAccess: false,
        req,
        user: req.user,
        where: {
          and: [
            { customer: { equals: input.customerId, }, },
            { id: { not_equals: input.addressId, }, }
          ],
        },
      });
      await req.payload.update({
        collection: "addresses",
        data: { isDefault: true, },
        id: input.addressId,
        overrideAccess: false,
        req,
        user: req.user,
      });
      if (started) await commitTransaction(req);

      return { addressId: input.addressId, };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async updateAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const existing = await req.payload.findByID({
      collection: "addresses",
      depth: 0,
      id: input.addressId,
      overrideAccess: false,
      req,
    });
    const customerId = typeof existing.customer === "number"
      ? existing.customer
      : existing.customer.id;

    if (String(customerId) !== String(input.customerId)) throw errors.FORBIDDEN();

    const updated = await req.payload.update({
      collection: "addresses",
      data: {
        ...addressData(input.data),
        ...(input.data.city !== undefined ? { city: input.data.city, } : {}),
        ...(input.data.label !== undefined ? { label: input.data.label, } : {}),
        ...(input.data.postalCode != null ? { postalCode: input.data.postalCode, } : {}),
        ...(input.data.province !== undefined ? { province: input.data.province, } : {}),
      },
      id: input.addressId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return toAddress(updated);
  },
};
