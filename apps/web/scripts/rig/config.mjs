import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const repoRoot = path.resolve(webRoot, "../..");
/** Everything the rig writes: secrets of this machine, logs, builds, results. Ignored by Git. */
export const rigRoot = path.join(webRoot, ".rig");

/**
 * Own ports, away from 3000 to 3003: a web build of the rig finds nothing on the default `CMS_URL`, so it is the build
 * without a CMS that the container image gets.
 */
export const ports = {
  api: 4312,
  cms: 4311,
  control: 4399,
  countApiToCms: 4323,
  countWebToApi: 4322,
  countWebToCms: 4321,
  publicApi: 4302,
  publicCdn: 4303,
  publicWeb: 4300,
  web: 4310,
};

export const publicOrigin = `https://localhost:${ports.publicWeb}`;
export const controlOrigin = `http://127.0.0.1:${ports.control}`;
export const publicApiUrl = `https://localhost:${ports.publicApi}/rpc`;

/** The address of a throw-away database. The rig drops and creates it, so it refuses any other host. */
export function databaseUrl() {
  const url = process.env.RIG_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5432/storefront_rig";
  const { hostname } = new URL(url);

  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("RIG_DATABASE_URL must be a local database: the rig drops it.");

  return url;
}

function openssl(...args) {
  execFileSync("openssl", args, { stdio: "ignore" });
}

/** Secrets and the certificate of this machine, made on the first run. */
export function rigSecrets() {
  const file = path.join(rigRoot, "secrets.json");
  const file_ = (name) => path.join(rigRoot, name);

  mkdirSync(path.join(rigRoot, "logs"), { recursive: true });
  if (!existsSync(file)) {
    const names = ["apiSession", "customerAssertion", "payload", "payment", "revalidation", "seedPassword", "serviceKey", "sms"];

    writeFileSync(file, JSON.stringify(Object.fromEntries(names.map((name) => [name, randomBytes(24).toString("hex")]))), { mode: 0o600 });
    openssl("genpkey", "-algorithm", "X25519", "-out", file_("seal-private.pem"));
    openssl("pkey", "-in", file_("seal-private.pem"), "-pubout", "-out", file_("seal-public.pem"));
    openssl(
      "req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "3650",
      "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
      "-keyout", file_("tls-key.pem"), "-out", file_("tls-cert.pem"),
    );
  }

  return {
    ...JSON.parse(readFileSync(file, "utf8")),
    sealPrivate: readFileSync(file_("seal-private.pem"), "utf8"),
    sealPublic: readFileSync(file_("seal-public.pem"), "utf8"),
    tlsCert: readFileSync(file_("tls-cert.pem")),
    tlsKey: readFileSync(file_("tls-key.pem")),
  };
}

export function serviceEnvironments() {
  const secrets = rigSecrets();
  const base = { HOME: process.env.HOME, NEXT_TELEMETRY_DISABLED: "1", PATH: process.env.PATH };
  const cms = {
    ...base,
    CDN_URL: `https://localhost:${ports.publicCdn}`,
    CUSTOMER_ASSERTION_SECRET: secrets.customerAssertion,
    DATABASE_URL: databaseUrl(),
    HOSTNAME: "127.0.0.1",
    NEXLOAD_SEAL_PUBLIC_KEY: secrets.sealPublic,
    PAYLOAD_SECRET: secrets.payload,
    PAYMENT_SERVICE_TOKEN: secrets.payment,
    PORT: String(ports.cms),
    SITE_URL: publicOrigin,
    SMS_SERVICE_TOKEN: secrets.sms,
    WEB_REVALIDATION_SECRET: secrets.revalidation,
    WEB_URL: `http://127.0.0.1:${ports.web}`,
  };

  return {
    api: {
      ...base,
      API_ALLOWED_ORIGINS: publicOrigin,
      API_SESSION_SECRET: secrets.apiSession,
      // The rig hands every request its own client address, so the rate limits never shape a measurement.
      API_TRUSTED_PROXY_HEADER: "x-real-ip",
      CMS_SERVICE_AUTHORIZATION: `service-accounts API-Key ${secrets.serviceKey}`,
      CMS_URL: `http://127.0.0.1:${ports.countApiToCms}`,
      CUSTOMER_ASSERTION_SECRET: secrets.customerAssertion,
      HOSTNAME: "127.0.0.1",
      NEXLOAD_SEAL_PRIVATE_KEY: secrets.sealPrivate,
      NODE_ENV: "production",
      PAYMENT_CALLBACK_URL: `${publicApiUrl}/payments/callback/zibal`,
      PAYMENT_RESULT_URL: `${publicApiUrl}/payments/result`,
      PAYMENT_SERVICE_TOKEN: secrets.payment,
      PORT: String(ports.api),
      PUBLIC_WEB_URL: publicOrigin,
      SMS_SERVICE_TOKEN: secrets.sms,
    },
    cms,
    seed: { ...cms, CMS_SEED_ADMIN_PASSWORD: secrets.seedPassword, CMS_SEED_SERVICE_API_KEY: secrets.serviceKey },
    web: {
      ...base,
      API_INTERNAL_URL: `http://127.0.0.1:${ports.countWebToApi}/rpc`,
      CMS_URL: `http://127.0.0.1:${ports.countWebToCms}`,
      HOSTNAME: "127.0.0.1",
      NODE_ENV: "production",
      NODE_OPTIONS: "--max-old-space-size=384",
      ...(process.env.NEXT_PRIVATE_DEBUG_CACHE ? { NEXT_PRIVATE_DEBUG_CACHE: "1" } : {}),
      PORT: String(ports.web),
      SITE_URL: publicOrigin,
      WEB_REVALIDATION_SECRET: secrets.revalidation,
    },
  };
}
