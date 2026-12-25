import type { CollectionConfig, Config } from "payload";

import { createShopPaymentPlugin } from "@/modules/payments";
import { createShopSmsPlugin } from "@/modules/sms";

/** What the SDK packages add before the presentation plugin runs. That plugin does not start without them. */
export async function sdkCollections(): Promise<CollectionConfig[]> {
  const withSms = await createShopSmsPlugin()({ collections: [] } as unknown as Config);
  const { collections } = await createShopPaymentPlugin()(withSms);

  return collections ?? [];
}
