/**
 * The network of the rig in one process: a compressing HTTP/2 edge before the storefront and the API, the media host,
 * and counting relays between the services. On the control port `GET /` reads the counts, `POST /` clears them, and
 * `POST /line?kbit=1638&latency=150` puts every browser on one slow line, `POST /line` opens it, and
 * `POST /cms-down` and `POST /cms-up` take the CMS away from the storefront and give it back.
 */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import http2 from "node:http2";
import path from "node:path";
import { pipeline } from "node:stream";
import { constants, createBrotliCompress, createGzip } from "node:zlib";

import { ports, repoRoot, rigSecrets } from "./config.mjs";
import { latency, paced, setLine } from "./line.mjs";

const { tlsCert: cert, tlsKey: key } = rigSecrets();
const agent = new http.Agent({ keepAlive: true, maxSockets: 512 });
const hopByHop = new Set(["connection", "host", "http2-settings", "keep-alive", "proxy-connection", "transfer-encoding", "upgrade"]);
const compressible = /^(?:text\/|application\/(?:javascript|json|manifest\+json)|image\/svg)/u;
let counts = {};
let client = 0;
let isCmsDown = false;

function count(relay, request) {
  const { pathname } = new URL(request.url, "http://rig");

  counts[relay] ??= {};
  counts[relay][`${request.method} ${pathname}`] = (counts[relay][`${request.method} ${pathname}`] ?? 0) + 1;
}

function compressor(accepted) {
  // The levels a proxy uses on the fly. Every chunk is flushed, or the edge would hold back a streamed page.
  if (accepted.includes("br")) return ["br", createBrotliCompress({ flush: constants.BROTLI_OPERATION_FLUSH, params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })];
  if (accepted.includes("gzip")) return ["gzip", createGzip({ flush: constants.Z_SYNC_FLUSH, level: 5 })];

  return null;
}

function relay(name, port, { compress = false } = {}) {
  return (request, response) => {
    count(name, request);
    const headers = Object.fromEntries(Object.entries(request.headers).filter(([header]) => !header.startsWith(":") && !hopByHop.has(header)));

    if (compress) {
      // The edge compresses, as a real one with Brotli would, so the services answer plain.
      delete headers["accept-encoding"];
      client = (client + 1) % 4_000_000;
      Object.assign(headers, {
        "x-forwarded-host": request.headers[":authority"] ?? request.headers.host,
        "x-forwarded-proto": "https",
        "x-real-ip": `10.${client >> 16}.${(client >> 8) & 255}.${client & 255}`,
      });
    }
    headers.host = request.headers[":authority"] ?? request.headers.host;

    const upstream = http.request({ agent, headers, host: "127.0.0.1", method: request.method, path: request.url, port }, (answer) => {
      const out = Object.fromEntries(Object.entries(answer.headers).filter(([header]) => !hopByHop.has(header)));
      const packed = compress && request.method !== "HEAD" && !out["content-encoding"] && compressible.test(out["content-type"] ?? "")
        ? compressor(String(request.headers["accept-encoding"] ?? ""))
        : null;

      if (packed) {
        const [encoding, stream] = packed;

        delete out["content-length"];
        out["content-encoding"] = encoding;
        out.vary = out.vary ? `${out.vary}, accept-encoding` : "accept-encoding";
        response.writeHead(answer.statusCode, out);
        pipeline(answer, stream, paced(request), response, () => {});
      } else {
        response.writeHead(answer.statusCode, out);
        if (compress) pipeline(answer, paced(request), response, () => {});
        else pipeline(answer, response, () => {});
      }
    });

    upstream.on("error", () => {
      if (!response.headersSent) response.writeHead(502);
      response.end();
    });
    pipeline(request, upstream, () => {});
  };
}

const types = { ".avif": "image/avif", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp" };

async function media(request, response) {
  count("media", request);
  const file = path.join(repoRoot, "apps/cms", path.normalize(decodeURIComponent(new URL(request.url, "http://rig").pathname)));
  const found = file.startsWith(path.join(repoRoot, "apps/cms/media/")) ? await stat(file).catch(() => null) : null;

  if (!found?.isFile()) {
    response.writeHead(404, { "cache-control": "no-store" });
    response.end();

    return;
  }
  response.writeHead(200, {
    "access-control-allow-origin": "*",
    "cache-control": "public, max-age=31536000, immutable",
    "content-length": found.size,
    "content-type": types[path.extname(file).toLowerCase()] ?? "application/octet-stream",
  });
  pipeline(createReadStream(file), paced(request), response, () => {});
}

/** The way there and back of a slow line stands before each answer. */
const secure = (port, handler) => http2.createSecureServer({ allowHTTP1: true, cert, key }, (request, response) => {
  if (latency() > 0) setTimeout(() => handler(request, response), latency());
  else handler(request, response);
}).listen(port, "127.0.0.1");
const plain = (port, handler) => http.createServer(handler).listen(port, "127.0.0.1");

secure(ports.publicWeb, relay("edge", ports.web, { compress: true }));
secure(ports.publicApi, relay("browserToApi", ports.api, { compress: true }));
secure(ports.publicCdn, (request, response) => void media(request, response));
const webToCms = relay("webToCms", ports.cms);

plain(ports.countWebToCms, (request, response) => {
  if (isCmsDown) request.socket.destroy();
  else webToCms(request, response);
});
plain(ports.countWebToApi, relay("webToApi", ports.api));
plain(ports.countApiToCms, relay("apiToCms", ports.cms));
plain(ports.control, (request, response) => {
  const { pathname, searchParams } = new URL(request.url, "http://rig");

  if (pathname === "/line") setLine(Number(searchParams.get("kbit")), Number(searchParams.get("latency")));
  else if (request.url === "/cms-down" || request.url === "/cms-up") isCmsDown = request.url === "/cms-down";
  else if (request.method === "POST") counts = {};
  response.writeHead(200, { "content-type": "application/json" });
  response.end(JSON.stringify(counts));
});
