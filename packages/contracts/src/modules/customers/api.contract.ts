import { oc } from "@orpc/contract";
import { addressEntity, customerEntity as userEntity } from "@repo/schema";
import { z } from "zod";

import { emptyInputSchema } from "../../shared/lib/index";
import { addressOutputSchema, addressProjectionSchema } from "./projection.schema";

const profileNameInputSchema = z.object({
  firstName: z.string().trim()
    .min(1)
    .max(100),
  lastName: z.string().trim()
    .min(1)
    .max(100),
});

const profileNameOutputSchema = z.object({
  customerId: userEntity.idSchema,
  fullName: z.string().trim()
    .min(1),
});

export const customersApiContract = {
  completeProfile: oc.route({ method: "POST", path: "/customers/profile", })
    .input(profileNameInputSchema)
    .output(profileNameOutputSchema),
  createAddress: oc.route({ method: "POST", path: "/customers/addresses", })
    .input(addressProjectionSchema.omit({ id: true, isDefault: true, }))
    .output(addressOutputSchema),
  listAddresses: oc.route({ method: "GET", path: "/customers/addresses", })
    .input(emptyInputSchema)
    .output(z.array(addressOutputSchema)),
  removeAddress: oc.route({ method: "DELETE", path: "/customers/addresses/{addressId}", })
    .input(z.object({ addressId: addressEntity.idSchema, }))
    .output(z.object({ removed: z.literal(true), })),
  setDefaultAddress: oc.route({
    method: "POST",
    path: "/customers/addresses/{addressId}/default",
  })
    .input(z.object({ addressId: addressEntity.idSchema, }))
    .output(z.object({ addressId: addressEntity.idSchema, })),
  updateAddress: oc.route({ method: "PATCH", path: "/customers/addresses/{addressId}", })
    .input(addressProjectionSchema.omit({ id: true, isDefault: true, }).partial()
      .extend({ addressId: addressEntity.idSchema, }))
    .output(addressOutputSchema),
  updateProfile: oc.route({ method: "PATCH", path: "/customers/profile", })
    .input(profileNameInputSchema)
    .output(profileNameOutputSchema),
};
