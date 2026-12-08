import type { cmsOperations } from "@repo/contracts/cms";
import type { z } from "zod";

import { match } from "ts-pattern";

type CustomOrderCatalog = z.infer<typeof cmsOperations.customOrders.getCatalog.output>;

export type ArtworkExtension = CustomOrderCatalog["settings"]["allowedFileExtensions"][number];

export type ArtworkRejection = "extension" | "signature" | "size" | "unsafe-svg";

export type ArtworkVerdict = { mimeType: string; ok: true } | { ok: false; reason: ArtworkRejection };

const BYTES_PER_MB = 1_024 * 1_024;

function ascii (text: string): number[] {
  return Array.from(text, (character) => character.charCodeAt(0));
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4E, 0x47];
const JPEG_SIGNATURE = [0xFF, 0xD8, 0xFF];
const PDF_SIGNATURE = ascii("%PDF-");
const POSTSCRIPT_SIGNATURE = ascii("%!PS-Adobe");
const DOS_EPS_SIGNATURE = [0xC5, 0xD0, 0xD3, 0xC6];

/** Elements that run code or embed another document, an entity declaration, and a CSS import. */
const UNSAFE_SVG_MARKUP = /<!ENTITY|<\s*(?:[\w.-]+:)?(?:script|foreignObject|iframe|embed|object)\b|@import/iu;
/** An event-handler attribute such as `onload=`. */
const EVENT_HANDLER_ATTRIBUTE = /[\s"'/]on[a-z]+\s*=/iu;
const HREF_ATTRIBUTE = /\b(?:[\w-]+:)?href\s*=\s*(["'])([\s\S]*?)\1/giu;
const CSS_URL = /url\(\s*["']?\s*([^)"'\s]*)/giu;
/** An internal reference or an embedded raster image; every other reference leaves the file. */
const INTERNAL_REFERENCE = /^(?:#|data:image\/(?:png|jpe?g|gif|webp)[;,])/iu;
/** The XML declaration, comments, a DOCTYPE without an internal subset, and whitespace before the root. */
const PROLOG_PART = /^(?:<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>[]*>|\s+)/iu;

function startsWith (bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.length <= bytes.byteLength && signature.every((byte, index) => bytes[index] === byte);
}

function decodeCharacterReferences (text: string): string {
  return text.replace(
    /&#(?:x([0-9a-f]+)|(\d+));?/giu, (_reference, hex: string | undefined, decimal: string | undefined) => {
      const codePoint = hex === undefined ? Number.parseInt(decimal ?? "", 10) : Number.parseInt(hex, 16);

      return Number.isInteger(codePoint) && codePoint <= 0x10_FF_FF ? String.fromCodePoint(codePoint) : "";
    }
  );
}

function hasExternalReference (text: string): boolean {
  const references = [
    ...Array.from(text.matchAll(HREF_ATTRIBUTE), (found) => found[2] ?? ""),
    ...Array.from(text.matchAll(CSS_URL), (found) => found[1] ?? "")
  ];

  return references.some((reference) => !INTERNAL_REFERENCE.test(reference.trim()));
}

function isUnsafeSvg (text: string): boolean {
  const decoded = decodeCharacterReferences(text);
  const compact = decoded.replace(/\s+/gu, "").toLowerCase();

  return UNSAFE_SVG_MARKUP.test(decoded)
    || EVENT_HANDLER_ATTRIBUTE.test(decoded)
    || compact.includes("javascript:")
    || compact.includes("vbscript:")
    || hasExternalReference(decoded);
}

/** True when the document, after its prolog, is one `svg` root element. */
function hasSvgRoot (text: string): boolean {
  let rest = text.replace(/^\uFEFF/u, "");

  for (let part = PROLOG_PART.exec(rest); part; part = PROLOG_PART.exec(rest)) {
    rest = rest.slice(part[0].length);
  }
  if (!/^<svg[\s/>]/u.test(rest)) return false;
  const body = rest.trimEnd();

  return /<\/svg\s*>$/u.test(body) || /^<svg\b[^>]*\/>$/u.test(body);
}

function svgVerdict (bytes: Uint8Array): ArtworkVerdict {
  let text: string;

  try {
    text = new TextDecoder("utf-8", { fatal: true, }).decode(bytes);
  } catch {
    // Bytes that are not UTF-8 are not an SVG document.
    return { ok: false, reason: "signature", };
  }
  if (isUnsafeSvg(text)) return { ok: false, reason: "unsafe-svg", };
  if (!hasSvgRoot(text)) return { ok: false, reason: "signature", };

  return { mimeType: "image/svg+xml", ok: true, };
}

function signatureVerdict (
  bytes: Uint8Array, mimeType: string, ...signatures: (readonly number[])[]
): ArtworkVerdict {
  return signatures.some((signature) => startsWith(bytes, signature))
    ? { mimeType, ok: true, }
    : { ok: false, reason: "signature", };
}

/** The settings extension a file name carries; `jpg` reads as `jpeg`. Null when the settings do not allow it. */
function allowedExtension (name: string, allowed: readonly ArtworkExtension[]): ArtworkExtension | null {
  const dot = name.lastIndexOf(".");
  const raw = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  const extension = raw === "jpg" ? "jpeg" : raw;

  return allowed.find((candidate) => candidate === extension) ?? null;
}

/**
 * Checks one customer artwork file against the custom-order settings: the extension, the size, and that the bytes
 * are what the extension claims. An SVG must have an `svg` root and nothing that runs code or loads another resource.
 */
export function validateArtworkFile (
  file: { bytes: Uint8Array; name: string; size: number },
  rules: { allowedExtensions: readonly ArtworkExtension[]; maxFileSizeMb: number }
): ArtworkVerdict {
  const extension = allowedExtension(
    file.name, rules.allowedExtensions
  );

  if (!extension) return { ok: false, reason: "extension", };
  if (file.size > rules.maxFileSizeMb * BYTES_PER_MB || file.bytes.byteLength > rules.maxFileSizeMb * BYTES_PER_MB) {
    return { ok: false, reason: "size", };
  }

  return match(extension)
    .with("png", () => signatureVerdict(file.bytes, "image/png", PNG_SIGNATURE))
    .with("jpeg", () => signatureVerdict(file.bytes, "image/jpeg", JPEG_SIGNATURE))
    .with("pdf", () => signatureVerdict(file.bytes, "application/pdf", PDF_SIGNATURE))
    .with("ai", () => signatureVerdict(file.bytes, "application/postscript", PDF_SIGNATURE, POSTSCRIPT_SIGNATURE))
    .with("eps", () => signatureVerdict(file.bytes, "application/postscript", POSTSCRIPT_SIGNATURE, DOS_EPS_SIGNATURE))
    .with("svg", () => svgVerdict(file.bytes))
    .exhaustive();
}
