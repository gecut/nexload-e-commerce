import type { CustomOrderHandlers } from "./custom-order.types";

import { customerHandlers } from "./_customer.operations";
import { replaceFileHandler } from "./_file-replacement.operations";
import { getStaffViewHandler } from "./_staff-view.operations";
import { staffHandlers } from "./_staff.operations";
import { getCatalogHandler } from "./catalog.operations";

/** Every custom-order CMS operation: the public catalog, the customer's own orders and the staff lifecycle. */
export const customOrderHandlers: CustomOrderHandlers = {
  ...customerHandlers,
  ...staffHandlers,
  getCatalog: getCatalogHandler,
  getStaffView: getStaffViewHandler,
  replaceFile: replaceFileHandler,
};
