const MAX_TEXT_LENGTH = 4_000;
const MAX_CAUSE_DEPTH = 5;
const SENSITIVE_VALUE_KEYS = [
  "authorization",
  "callback(?:Url)?",
  "cookie",
  "deliveryCode",
  "email",
  "merchant(?:Id)?",
  "otp(?:Code)?",
  "password",
  "phone",
  "providerData",
  "recipient",
  "secret",
  "token",
  "verificationCode"
].join("|");
const SENSITIVE_VALUE_PATTERN = new RegExp(
  `((?:"|')?(?:${SENSITIVE_VALUE_KEYS})(?:"|')?\\s*[:=]\\s*)`
  + "(?:\"(?:\\\\.|[^\"])*\"|'(?:\\\\.|[^'])*'|[^\\s,;}]+)", "giu"
);

export type SerializedLogError = {
  cause?: SerializedLogError
  code?: string
  message: string
  name: string
  stack?: string
  status?: number
};

const FAILED_QUERY = "Failed query:";
const QUERY_PARAMETERS = "\nparams:";
const STACK_FRAME = "\n    at ";

/**
 * The database layer writes the parameters of a query behind it, and one of them may be a name that somebody typed.
 * Two plain searches and no pattern: a pattern takes quadratic time on a text that repeats its start.
 */
function findParameters (text: string): number {
  const query = text.indexOf(FAILED_QUERY);
  const parameters = query < 0 ? -1 : text.indexOf(QUERY_PARAMETERS, query);

  return parameters < 0 ? -1 : parameters + QUERY_PARAMETERS.length;
}

function withoutParameters (message: string): string {
  const parameters = findParameters(message);

  return parameters < 0 ? message : `${message.slice(0, parameters)} [REDACTED]`;
}

/** The stack repeats the message, which can hold lines of its own. What is left belongs to an earlier message. */
function stackWithoutParameters (stack: string, message: string): string {
  let rest = stack.replace(message, () => withoutParameters(message));
  let safe = "";

  for (let parameters = findParameters(rest); parameters >= 0; parameters = findParameters(rest)) {
    const frame = rest.indexOf(STACK_FRAME, parameters);

    safe += `${rest.slice(0, parameters)} [REDACTED]`;
    rest = frame < 0 ? "" : rest.slice(frame);
  }

  return safe + rest;
}

function redactText (value: string): string {
  return value
    .replace(
      /\bBearer\s+[A-Za-z0-9._~-]+/giu, "Bearer [REDACTED]"
    )
    .replace(
      /((?:"|')?(?:body|input|payload)(?:"|')?\s*[:=]\s*).+$/gimu, "$1[REDACTED]"
    )
    .replace(
      SENSITIVE_VALUE_PATTERN, "$1[REDACTED]"
    )
    .replace(
      /(^|[^\d])(?:\+98|0098|0)?9\d{9}(?!\d)/gu, "$1[REDACTED_PHONE]"
    )
    .replace(
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu, "[REDACTED_EMAIL]"
    )
    .replace(
      /(https?:\/\/[^\s?]+)\?[^\s]*/giu, "$1?[REDACTED]"
    )
    .replace(
      /\b(?:\d[ -]*?){13,19}\b/gu, "[REDACTED_NUMBER]"
    )
    .slice(
      0, MAX_TEXT_LENGTH
    );
}

function text (value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;

  return redactText(value);
}

function recordValue (
  value: unknown, key: string
): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;

  return key in value ? (value as Record<string, unknown>)[key] : undefined;
}

function serialize (
  error: unknown,
  depth: number,
  seen: Set<object>
): SerializedLogError {
  if (depth > MAX_CAUSE_DEPTH) {
    return { message: "Cause chain truncated.", name: "ErrorCause", };
  }

  if (error && typeof error === "object") {
    if (seen.has(error)) {
      return { message: "Circular error cause.", name: "ErrorCause", };
    }
    seen.add(error);
  }

  const isError = error instanceof Error;
  const name = isError
    ? error.name
    : text(recordValue(
      error, "name"
    )) ?? "UnknownError";
  const message = isError
    ? error.message
    : text(recordValue(
      error, "message"
    )) ?? (typeof error === "string" || typeof error === "number" || typeof error === "boolean"
      ? String(error)
      : "Unknown error");
  const stack = isError
    ? error.stack
    : text(recordValue(
      error, "stack"
    ));
  const codeValue = recordValue(
    error, "code"
  );
  const statusValue = recordValue(
    error, "status"
  ) ?? recordValue(
    error, "statusCode"
  );
  const causeValue = isError
    ? error.cause
    : recordValue(
      error, "cause"
    );
  const result: SerializedLogError = {
    message: redactText(withoutParameters(message)),
    name: redactText(name).slice(
      0, 256
    ),
  };

  if (stack) result.stack = redactText(stackWithoutParameters(stack, message));
  if (typeof codeValue === "string" && (/^[A-Z][A-Z0-9_ -]{0,127}$/u).test(codeValue)) {
    result.code = codeValue;
  }
  if (typeof statusValue === "number" && Number.isInteger(statusValue) && statusValue >= 100 && statusValue <= 599) {
    result.status = statusValue;
  }
  if (causeValue !== undefined) result.cause = serialize(
    causeValue, depth + 1, seen
  );

  return result;
}

export function serializeLogError (error: unknown): SerializedLogError {
  try {
    return serialize(
      error, 0, new Set<object>()
    );
  } catch (serializationError) {
    return {
      cause: serializeLogError(serializationError),
      message: "Unable to serialize the original error.",
      name: "LogSerializationError",
    };
  }
}
