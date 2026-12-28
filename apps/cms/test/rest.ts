import type { Payload } from "payload";

import { randomInt, randomUUID } from "node:crypto";

import { handleEndpoints } from "payload";

import type { Staff } from "@/generated/payload-types";

type RestAnswer = { body: { doc?: { id: number } }; status: number };

/** Sends JSON to the REST API of Payload as a signed-in member of the staff, through the token of a real login. */
export async function restAsStaff(
  payload: Payload,
  role: Staff["role"],
): Promise<(method: "PATCH" | "POST", path: string, data: object) => Promise<RestAnswer>> {
  const { default: config } = await import("../src/payload.config");
  const credentials = {
    password: randomUUID(),
    username: `+9894${String(randomInt(0, 100_000_000)).padStart(8, "0")}`,
  };

  await payload.create({
    collection: "staff",
    data: { ...credentials, firstName: "کارمند", lastName: "آزمایشی", role, status: "active", },
    overrideAccess: true,
  });
  const { token } = await payload.login({ collection: "staff", data: credentials, });

  return async (method, path, data) => {
    const response = await handleEndpoints({
      config,
      request: new Request(`http://localhost:3001/api/${path}`, {
        body: JSON.stringify(data),
        headers: { authorization: `JWT ${token}`, "content-type": "application/json", },
        method,
      }),
    });

    return { body: await response.json() as RestAnswer["body"], status: response.status, };
  };
}
