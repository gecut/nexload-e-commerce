import type { Payload } from "payload";

import { createHash } from "node:crypto";

import type { Customer, Staff } from "../generated/payload-types";

import { hashCustomerPassword } from "../modules/auth/customer-credentials";
import { recordSeedAction, upsert } from "./seed-helpers";

export type SeedPrincipals = {
  admin: Staff
  customersByPhone: Map<string, Customer>
  staffByDisplayName: Map<string, Staff>
};

const staffRows = [
  {
    displayName: "مدیر فروشگاه",
    firstName: "مدیر",
    lastName: "فروشگاه",
    role: "admin" as const,
    username: "+989120000000",
  },
  {
    displayName: "سینا مقدم",
    firstName: "سینا",
    lastName: "مقدم",
    role: "employee" as const,
    username: "+989120000001",
  },
  {
    displayName: "محمد رحمانی",
    firstName: "محمد",
    lastName: "رحمانی",
    role: "employee" as const,
    username: "+989120000002",
  },
  {
    displayName: "مجله کلاهت باکس",
    firstName: "مجله",
    lastName: "کلاهت باکس",
    role: "employee" as const,
    username: "+989120000003",
  },
] as const;

const customerRows = [
  { firstName: "مریم", lastName: "رضایی", phone: "+989130000001", },
  { firstName: "علی", lastName: "محمدی", phone: "+989120000011", },
  { firstName: "سارا", lastName: "کریمی", phone: "+989350000021", },
  { firstName: "امیر", lastName: "حسینی", phone: "+989150000031", },
] as const;

export async function seedPrincipals(
  payload: Payload,
  summary: Record<string, { created: number; updated: number }>,
): Promise<SeedPrincipals> {
  const password = process.env.CMS_SEED_ADMIN_PASSWORD?.trim() || "NexloadSeed!1405";

  if (password.length < 8) {
    throw new Error("CMS_SEED_ADMIN_PASSWORD must contain at least 8 characters.");
  }

  const staffByDisplayName = new Map<string, Staff>();

  for (const row of staffRows) {
    const existing = await payload.find({
      collection: "staff",
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { username: { equals: row.username, }, },
    });
    const current = existing.docs[0];
    const staff = current
      ? await payload.update({
        collection: "staff",
        context: { seed: true, skipRevalidate: true, },
        data: {
          firstName: row.firstName,
          lastName: row.lastName,
          role: row.role,
          status: "active",
        },
        id: current.id,
        overrideAccess: true,
      })
      : await payload.create({
        collection: "staff",
        context: { seed: true, skipRevalidate: true, },
        data: {
          firstName: row.firstName,
          lastName: row.lastName,
          password,
          role: row.role,
          status: "active",
          username: row.username,
        },
        overrideAccess: true,
      });
    recordSeedAction(summary, "staff", current ? "updated" : "created");
    staffByDisplayName.set(row.displayName, staff);
  }

  const admin = staffByDisplayName.get("مدیر فروشگاه");

  if (!admin) throw new Error("Seed admin was not created.");
  const runtime = { admin, payload, summary, };

  const serviceAPIKey = process.env.CMS_SEED_SERVICE_API_KEY?.trim();
  const serviceIdentifier = serviceAPIKey ? "api" : "local-web-seed";
  const serviceAccounts = await payload.find({
    collection: "service-accounts",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { identifier: { equals: serviceIdentifier, }, },
  });
  const existingServiceAccount = serviceAccounts.docs[0];
  const serviceAccountData = {
    active: true,
    identifier: serviceIdentifier,
    name: serviceAPIKey ? "رابط API محلی" : "وب محلی (نمونه)",
    scopes: [
      "catalog:read" as const,
      "content:read" as const,
      "commerce:write" as const,
      "payments:verify" as const,
      "health:diagnostics" as const,
    ],
  };

  if (existingServiceAccount) {
    await payload.update({
      collection: "service-accounts",
      context: { seed: true, skipRevalidate: true, },
      data: serviceAPIKey
        ? { ...serviceAccountData, apiKey: serviceAPIKey, enableAPIKey: true, }
        : serviceAccountData,
      id: existingServiceAccount.id,
      overrideAccess: true,
    });
  } else {
    await payload.create({
      collection: "service-accounts",
      context: { seed: true, skipRevalidate: true, },
      data: serviceAPIKey
        ? { ...serviceAccountData, apiKey: serviceAPIKey, enableAPIKey: true, }
        : { ...serviceAccountData, enableAPIKey: false, },
      overrideAccess: true,
    });
  }
  recordSeedAction(summary, "service-accounts", existingServiceAccount ? "updated" : "created");

  const customersByPhone = new Map<string, Customer>();

  for (const row of customerRows) {
    const existing = await payload.find({
      collection: "customers",
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { phone: { equals: row.phone, }, },
    });
    const current = existing.docs[0];
    const customer = current
      ? await payload.update({
        collection: "customers",
        context: { seed: true, skipRevalidate: true, },
        data: {
          firstName: row.firstName,
          lastName: row.lastName,
          phoneVerifiedAt: "2026-08-01T09:00:00.000Z",
          status: "active",
        },
        id: current.id,
        overrideAccess: true,
        user: admin,
      })
      : await payload.create({
        collection: "customers",
        context: { seed: true, skipRevalidate: true, },
        data: {
          firstName: row.firstName,
          lastName: row.lastName,
          passwordChangedAt: "2026-08-01T09:00:00.000Z",
          passwordFailedAttempts: 0,
          passwordHash: await hashCustomerPassword(password),
          phone: row.phone,
          phoneVerifiedAt: "2026-08-01T09:00:00.000Z",
          status: "active",
        },
        overrideAccess: true,
        user: admin,
      });
    recordSeedAction(summary, "customers", current ? "updated" : "created");
    customersByPhone.set(row.phone, customer);
  }

  const firstCustomer = customersByPhone.get(customerRows[0].phone);

  if (!firstCustomer) throw new Error("Seed customer was not created.");
  const codeHash = createHash("sha256").update("000000").digest("hex");
  await upsert(
    runtime,
    "auth-challenges",
    { token: { equals: "seed-login-consumed", }, },
    {
      attempts: 1,
      codeHash,
      consumedAt: "2026-08-02T09:01:00.000Z",
      customer: firstCustomer.id,
      expiresAt: "2026-08-02T09:05:00.000Z",
      phone: firstCustomer.phone,
      purpose: "login",
      token: "seed-login-consumed",
    },
  );
  await upsert(
    runtime,
    "auth-challenges",
    { token: { equals: "seed-reset-expired", }, },
    {
      attempts: 0,
      codeHash,
      consumedAt: null,
      customer: firstCustomer.id,
      expiresAt: "2026-08-03T09:05:00.000Z",
      phone: firstCustomer.phone,
      purpose: "reset-password",
      token: "seed-reset-expired",
    },
  );

  return { admin, customersByPhone, staffByDisplayName, };
}
