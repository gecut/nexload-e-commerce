import * as z from "zod";

/**
 * JSON text decoded and checked against `schema`. A multipart body carries every value as text and drops empty
 * arrays, so the data travels as one JSON field beside its files.
 */
export function jsonText<T extends z.core.$ZodType> (schema: T) {
  return z.codec(
    z.string(), schema, {
      decode: (text, ctx) => {
        try {
          // The parsed value is checked against `schema` next, so the cast claims nothing unchecked.
          return JSON.parse(text) as z.input<T>;
        } catch {
          // Bad JSON text is an input issue, not a server failure.
          ctx.issues.push({
            code: "invalid_format",
            format: "json",
            input: text,
            message: "داده ارسال‌شده معتبر نیست.",
          });

          return z.NEVER;
        }
      },
      encode: (value) => JSON.stringify(value),
    }
  );
}
