import type { PayloadRequest } from "payload";

import { requireCustomer } from "@/modules/auth";
import { isStaff, relationId } from "@/shared/lib";

import type { ReturnPhoto } from "../../generated/payload-types";
import type { ReturnHandlers } from "./return.types";

import { photoContent } from "./_photo-file.service";
import { findReturn } from "./_request-write.service";

function findPhoto(req: PayloadRequest, photoId: number | string): Promise<ReturnPhoto | null> {
  return req.payload.findByID({
    collection: "return-photos",
    depth: 0,
    disableErrors: true,
    id: photoId,
    // Deliberate overrideAccess exception: photos have no read access; the operations below check who asks.
    overrideAccess: true,
    req,
  });
}

export const downloadPhotoHandler: ReturnHandlers["downloadPhoto"] = async ({ errors, input, req, }) => {
  const customer = await requireCustomer(req, errors, input.customerId);
  const photo = await findPhoto(req, input.photoId);
  const request = photo && await findReturn(req, relationId(photo.orderReturn));

  if (!photo || !request || relationId(request.customer) !== customer.id) throw errors.NOT_FOUND();

  return photoContent(req, photo);
};

export const downloadStaffPhotoHandler: ReturnHandlers["downloadStaffPhoto"] = async ({ errors, input, req, }) => {
  if (!isStaff(req.user)) throw errors.FORBIDDEN();
  const photo = await findPhoto(req, input.photoId);

  if (!photo) throw errors.NOT_FOUND();

  return photoContent(req, photo);
};
