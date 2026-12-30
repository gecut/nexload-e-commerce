import { mock, type TestContext } from "node:test";

/**
 * Test-only: stands in for the storefront and gives the tags of every message that reaches it, one list per message,
 * until the test ends. Other requests of the process get an empty answer, as nothing in these tests waits for one.
 */
export async function storefrontMessages(t: TestContext): Promise<string[][]> {
  const { revalidator } = await import("@/modules/integration");
  const messages: string[][] = [];

  // A test file that ran before may still be sending: its messages must not arrive here.
  await revalidator.flush();
  mock.method(globalThis, "fetch", (url: unknown, init?: RequestInit) => {
    if (String(url).endsWith("/api/revalidate")) {
      messages.push((JSON.parse(String(init?.body)) as { tags: string[] }).tags);
    }

    return Promise.resolve(new Response(null, { status: 200, }));
  });
  t.after(() => mock.restoreAll());

  return messages;
}
