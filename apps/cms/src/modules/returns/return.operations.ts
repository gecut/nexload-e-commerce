import type { ReturnHandlers } from "./return.types";

import { createHandler, optionsHandler } from "./_customer.operations";
import { approveHandler, closeHandler, rejectHandler } from "./_decision.operations";
import { downloadPhotoHandler, downloadStaffPhotoHandler } from "./_photo.operations";
import { getStaffViewHandler } from "./_staff-view.operations";

export const returnHandlers: ReturnHandlers = {
  approve: approveHandler,
  close: closeHandler,
  create: createHandler,
  downloadPhoto: downloadPhotoHandler,
  downloadStaffPhoto: downloadStaffPhotoHandler,
  getStaffView: getStaffViewHandler,
  options: optionsHandler,
  reject: rejectHandler,
};
