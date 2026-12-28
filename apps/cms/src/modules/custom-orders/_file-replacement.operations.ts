import { cleanupStagedFiles, stagedFiles, writeCmsEvent } from "@/shared/lib";

import type { CustomOrderHandlers } from "./custom-order.types";

import { artworkExtension, stageArtworkFile } from "./_file.service";
import {
  findStaffCustomOrder,
  lockOrRefuse,
  requireStaff,
  writeCustomOrder,
  writeStaffEvent,
} from "./_staff-write.service";
import { readArtworkRules } from "./catalog.operations";
import { acceptsFileReplacement } from "./lifecycle.service";

/**
 * Replaces one active artwork file: the new file becomes the active one, the previous one stays as history with its
 * replacement time and reason. A file written before a rollback is deleted again.
 */
export const replaceFileHandler: CustomOrderHandlers["replaceFile"] = async ({ errors, input, req, }) => {
  const staff = requireStaff(req, errors);
  const customOrder = await findStaffCustomOrder(req, errors, input.customOrderId);
  const upload = {
    data: new Uint8Array(Buffer.from(input.file.contentBase64, "base64")),
    filename: input.file.filename,
    placementCode: input.file.placementCode,
  };
  const extension = artworkExtension(upload, await readArtworkRules(req));

  if (!extension) throw errors.BAD_REQUEST();
  const staged = stagedFiles(req, "custom-order-files");

  return writeCustomOrder(req, {
    async apply() {
      const locked = await lockOrRefuse(req, errors, customOrder.id);

      if (!acceptsFileReplacement(locked.status)) throw errors.CONFLICT();
      const found = await req.payload.find({
        collection: "custom-order-files",
        depth: 0,
        limit: 1,
        // Files have no read access; the staff check above is the authorization.
        overrideAccess: true,
        req,
        where: { and: [{ id: { equals: input.fileId, }, }, { customOrder: { equals: locked.id, }, }], },
      });
      const previous = found.docs[0];

      if (!previous) throw errors.NOT_FOUND();
      if (previous.active === false) throw errors.CONFLICT();
      if (previous.placementCode !== upload.placementCode) throw errors.BAD_REQUEST();
      await req.payload.update({
        collection: "custom-order-files",
        data: { active: false, replacedAt: new Date().toISOString(), replacementReason: input.reason, },
        id: previous.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      const replacement = await stageArtworkFile(req, staged, {
        customOrderId: locked.id,
        extension,
        upload,
        uploadedBy: { id: staff.actorId, name: staff.actorName, type: "staff", },
      });

      await writeStaffEvent(req, staff, {
        customOrder: locked.id,
        metadata: { fileId: replacement.id, placementCode: previous.placementCode, previousFileId: previous.id, },
        note: input.reason,
        type: "file-replaced",
      });

      return {
        customOrder: await req.payload.findByID({ collection: "custom-orders", depth: 0, id: locked.id, overrideAccess: true, req, }),
        log: () => writeCmsEvent(
          "success",
          {
            customOrderId: locked.id,
            event: "custom-order.file.replaced",
            fileId: replacement.id,
            previousFileId: previous.id,
          },
          "Custom-order artwork file replaced",
        ),
      };
    },
    rollback: () => cleanupStagedFiles(staged),
  });
};
