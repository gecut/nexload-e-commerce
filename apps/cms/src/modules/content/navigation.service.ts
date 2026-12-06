import type { PayloadRequest } from "payload";

// Reads the navigation global with the caller's access, as the storefront menu items.
export async function readNavigation(req: PayloadRequest,) {
  const navigation = await req.payload.findGlobal({
    slug: "navigation",
    depth: 0,
    overrideAccess: false,
    req,
  },);

  return (navigation.items ?? []).map((item,) => ({
    label: item.label,
    newTab: item.newTab ?? false,
    url: item.url,
  }),);
}
