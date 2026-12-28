import type { Payload } from "payload";

import type { Staff } from "@/generated/payload-types";

import type { SeedClock } from "../seed-clock";
import type { SeedSummary } from "../seed-helpers";

import { daysBefore, recordSeedAction, SEED_CONTEXT } from "../seed-helpers";

export const DEMO_ADMIN = "+989120000000";

/** The staff sign in with these numbers and the password of `CMS_SEED_ADMIN_PASSWORD`. */
const staffRows = [
  { firstName: "نرگس", lastName: "صادقی", role: "admin", username: DEMO_ADMIN, },
  { firstName: "سینا", lastName: "مقدم", role: "employee", username: "+989120000001", },
] as const;

const PASSWORD_LENGTH = 8;

export type DemoStaff = { admin: Staff; support: Staff };

/** The one password of every demo login. It has no fallback, because a password in the code is known to everybody. */
export function demoPassword(environment: Record<string, string | undefined>): string {
  const password = environment.CMS_SEED_ADMIN_PASSWORD?.trim() ?? "";

  if (password.length < PASSWORD_LENGTH) {
    throw new Error(`Set CMS_SEED_ADMIN_PASSWORD to at least ${PASSWORD_LENGTH} characters: it is the password of the demo logins.`);
  }

  return password;
}

/** An admin and a person of the support. A login that exists keeps its password, its role and its name. */
export async function seedStaff(
  payload: Payload,
  clock: SeedClock,
  { now, password, summary }: { now: Date; password: string; summary: SeedSummary },
): Promise<DemoStaff> {
  clock.moveTo(daysBefore(now, 320));
  const rows: Staff[] = [];

  for (const { username, ...row } of staffRows) {
    const found = await payload.find({
      collection: "staff",
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { username: { equals: username, }, },
    });

    if (found.docs[0]) {
      rows.push(found.docs[0]);
      continue;
    }
    rows.push(await payload.create({
      collection: "staff",
      context: SEED_CONTEXT,
      data: { ...row, password, status: "active", username, },
      overrideAccess: true,
    }));
    recordSeedAction(summary, "staff", "created");
  }
  clock.moveTo(now);
  const [admin, support] = rows;

  if (!admin || !support) throw new Error("The demo staff were not created.");

  return { admin, support, };
}
