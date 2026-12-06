import type {
  RequestHeadersPluginContext,
  ResponseHeadersPluginContext
} from "@orpc/server/plugins";

import type { CartOwner, Session } from "./session.util";

export type ApiBaseContext = RequestHeadersPluginContext & ResponseHeadersPluginContext & {
  clientAddress: string | undefined
};
export type ApiAuthContext = ApiBaseContext & { session: Session };
export type ApiCartContext = ApiBaseContext & {
  cartOwner: CartOwner
  session: Session | null
};
