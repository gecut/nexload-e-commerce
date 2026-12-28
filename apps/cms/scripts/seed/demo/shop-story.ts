import type { PayloadRequest } from "payload";

import { createHmac } from "node:crypto";

import type { Customer, ServiceAccount, Staff } from "@/generated/payload-types";

import { cmsEnv } from "@/shared/lib";

import type { SeedClock } from "../seed-clock";
import type { SeedRuntime } from "../seed-helpers";

import { inSeedTransaction } from "../seed-helpers";
import { alignDatabaseTimes, deliverOutbox } from "./delivery";

/** One request that plays a story of the shop: customer and staff act on it in turns, at the time of the story. */
export type ShopStory = {
  /** `apps/api` for somebody who is not signed in. */
  asApi: <Result>(moment: Date, act: (req: PayloadRequest) => Promise<Result>) => Promise<Result>
  asCustomer: <Result>(moment: Date, customer: Customer, act: (req: PayloadRequest) => Promise<Result>) => Promise<Result>
  asShop: <Result>(moment: Date, act: (req: PayloadRequest) => Promise<Result>) => Promise<Result>
  asStaff: <Result>(moment: Date, staff: Staff, act: (req: PayloadRequest) => Promise<Result>) => Promise<Result>
  req: PayloadRequest
};

/** The signed statement of `apps/api` that this customer is signed in. It holds for a minute of the current clock. */
function customerHeaders(customer: Customer): Headers {
  const issuedAt = String(Math.floor(Date.now() / 1_000));
  const version = String(customer.sessionVersion);
  const signature = createHmac("sha256", cmsEnv.customerAssertionSecret)
    .update(`${customer.id}:${version}:${issuedAt}`)
    .digest("base64url");

  return new Headers({
    "x-customer-id": String(customer.id),
    "x-customer-issued-at": issuedAt,
    "x-customer-session-version": version,
    "x-customer-signature": signature,
  });
}

/**
 * Plays one story in one transaction, so a story is there as a whole or not at all, and a later run can skip it by its
 * first row. After each act the times that PostgreSQL wrote itself move to the time of the story, and the events of the
 * act reach the customer's account at once: no job finds anything to send later.
 */
export async function playStory<Result>(
  runtime: SeedRuntime,
  { api, clock }: { api: ServiceAccount; clock: SeedClock },
  play: (story: ShopStory) => Promise<Result>,
): Promise<Result> {
  return inSeedTransaction(runtime, async (req) => {
    async function act<Acted>(
      moment: Date,
      actor: { headers?: () => Headers; user: PayloadRequest["user"] },
      work: (req: PayloadRequest) => Promise<Acted>,
    ): Promise<Acted> {
      clock.moveTo(moment);
      req.user = actor.user;
      req.headers = actor.headers?.() ?? new Headers();
      const result = await work(req);

      await alignDatabaseTimes(req);
      await deliverOutbox(req);

      return result;
    }

    const service = { ...api, collection: "service-accounts", } as const;

    return play({
      asApi: (moment, work) => act(moment, { user: service, }, work),
      asCustomer: (moment, customer, work) => act(
        moment,
        { headers: () => customerHeaders(customer), user: service, },
        work,
      ),
      asShop: (moment, work) => act(moment, { user: null, }, work),
      asStaff: (moment, staff, work) => act(moment, { user: { ...staff, collection: "staff", }, }, work),
      req,
    });
  });
}
