import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { describe, test } from "node:test";

import { createSealer } from "@nexload-sdk/seal";
import { createOpener, isSealError } from "@nexload-sdk/seal/open";

function createKeyPair() {
  const { privateKey, publicKey } = generateKeyPairSync("x25519");

  return {
    privateKey: privateKey.export({ format: "pem", type: "pkcs8" }).toString(),
    publicKey: publicKey.export({ format: "pem", type: "spki" }).toString(),
  };
}

describe("seal under the Bun runtime", () => {
  test("seal from the public key opens under Bun with the private key", async () => {
    const { privateKey, publicKey } = createKeyPair();
    const sealer = createSealer({ publicKey, purpose: "nexload:sms" });
    const opener = createOpener({ privateKeys: [privateKey], purpose: "nexload:sms" });

    const token = await sealer.seal({ apiKey: "k-123456789" });

    assert.deepEqual(await opener.open(token), { apiKey: "k-123456789" });
  });

  test("a token of another purpose is refused before decrypting", async () => {
    const { privateKey, publicKey } = createKeyPair();
    const sealer = createSealer({ publicKey, purpose: "nexload:sms" });
    const paymentOpener = createOpener({ privateKeys: [privateKey], purpose: "nexload:payment" });

    const token = await sealer.seal({ apiKey: "k-123456789" });

    await assert.rejects(paymentOpener.open(token), (error: unknown) => isSealError(error) && error.code === "SEAL_PURPOSE_MISMATCH");
  });
});
