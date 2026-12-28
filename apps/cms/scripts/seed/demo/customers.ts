import type { Address, Customer, ServiceAccount } from "@/generated/payload-types";

import { hashCustomerPassword } from "@/modules/auth";

import type { SeedClock } from "../seed-clock";
import type { SeedRuntime } from "../seed-helpers";

import { daysBefore, requiredSeedValue, SEED_CONTEXT, upsert } from "../seed-helpers";
import { demoBuyers, demoVisitors } from "./people";

export type DemoCustomers = {
  addressByPhone: Map<string, Address>
  api: ServiceAccount
  customersByPhone: Map<string, Customer>
};

/**
 * The account that `apps/api` calls the CMS with. `CMS_SEED_SERVICE_API_KEY` gives it the key of the local API; without
 * the key the account has none and nobody can use it.
 */
async function seedServiceAccount(runtime: SeedRuntime): Promise<ServiceAccount> {
  const apiKey = process.env.CMS_SEED_SERVICE_API_KEY?.trim();
  const identifier = apiKey ? "api" : "local-web-seed";
  const account = await upsert(runtime, "service-accounts", { identifier: { equals: identifier, }, }, {
    active: true,
    identifier,
    name: apiKey ? "رابط API محلی" : "وب محلی (نمونه)",
    scopes: ["catalog:read", "content:read", "commerce:write", "payments:verify", "health:diagnostics"],
  }, { enableAPIKey: false, });

  if (!apiKey || (account.enableAPIKey && account.apiKey === apiKey)) return account;

  return runtime.payload.update({
    collection: "service-accounts",
    context: SEED_CONTEXT,
    data: { apiKey, enableAPIKey: true, },
    id: account.id,
    overrideAccess: true,
  });
}

/** Two used-up sign-in codes, so the list of codes is not empty. Neither can be used again. */
async function seedChallenges(runtime: SeedRuntime, clock: SeedClock, customer: Customer): Promise<void> {
  const rows = [
    { attempts: 1, purpose: "login", token: "demo-login-used", usedDaysAgo: 3, },
    { attempts: 0, purpose: "reset-password", token: "demo-reset-expired", usedDaysAgo: 12, },
  ] as const;

  for (const { usedDaysAgo, ...row } of rows) {
    const createdAt = daysBefore(runtime.now, usedDaysAgo);

    clock.moveTo(createdAt);
    await upsert(
      runtime,
      "auth-challenges",
      { token: { equals: row.token, }, },
      { customer: customer.id, phone: customer.phone, purpose: row.purpose, token: row.token, },
      {
        attempts: row.attempts,
        codeHash: "0".repeat(64),
        consumedAt: row.purpose === "login" ? createdAt.toISOString() : null,
        expiresAt: new Date(createdAt.getTime() + 5 * 60_000).toISOString(),
      },
    );
  }
}

export async function seedCustomers(runtime: SeedRuntime, clock: SeedClock, password: string): Promise<DemoCustomers> {
  const addressByPhone = new Map<string, Address>();
  const customersByPhone = new Map<string, Customer>();
  const passwordHash = await hashCustomerPassword(password);

  for (const person of [...demoBuyers, ...demoVisitors]) {
    clock.moveTo(daysBefore(runtime.now, person.joinedDaysAgo));
    const joinedAt = new Date().toISOString();
    const customer = await upsert(
      runtime,
      "customers",
      { phone: { equals: person.phone, }, },
      { firstName: person.firstName, lastName: person.lastName, phone: person.phone, status: "active", },
      { passwordChangedAt: joinedAt, passwordFailedAttempts: 0, passwordHash, phoneVerifiedAt: joinedAt, sessionVersion: 1, },
    );
    const address = await upsert(
      runtime,
      "addresses",
      { and: [{ customer: { equals: customer.id, }, }, { postalCode: { equals: person.address.postalCode, }, }], },
      {
        ...person.address,
        customer: customer.id,
        recipientFirstName: person.firstName,
        recipientLastName: person.lastName,
        recipientPhone: person.phone,
      },
      { isDefault: true, label: "خانه", },
    );

    addressByPhone.set(person.phone, address);
    customersByPhone.set(person.phone, customer);
  }
  await seedChallenges(runtime, clock, requiredSeedValue([...customersByPhone.values()][0], "a customer"));
  clock.moveTo(runtime.now);

  return { addressByPhone, api: await seedServiceAccount(runtime), customersByPhone, };
}
