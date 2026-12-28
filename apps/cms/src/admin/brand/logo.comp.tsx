import { shopIdentity } from "@repo/schema/content/shop-identity";

import { BrandTile } from "./_mark.comp";

/** Payload `graphics.Logo`: shown on the login page. */
export function BrandLogo() {
  return (
    <span className="admin-brand">
      <BrandTile size="logo" />
      <span className="admin-brand__name">{shopIdentity.name}</span>
    </span>
  );
}
