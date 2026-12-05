# SMS

This file records the contract of the Kavenegar SMS provider as far as it could be read, and the constants that phase 08 takes from it (spec U-7, plan P08-T1).

## 1. Sources and confidence

The official REST reference <https://kavenegar.com/rest.html> could not be read on 2026-12-05: every fetch of it failed with `Socket is closed`. Per ruling P08 R-2, the facts below come from the official client libraries and from third-party packages that wrap the same REST API. Each fact carries one of two labels:

- **confirmed (SDK source):** read directly in the source of the official PHP client.
- **unverified:** stated by a third-party package, or recalled from the provider's status table, and not seen on the official page. Confirm it in the provider panel or on the official page before relying on it.

Pages read:

- Official PHP client source, `verifyLookup` and `accountInfo`: <https://raw.githubusercontent.com/kavenegar/kavenegar-php/master/src/KavenegarApi.php> (client version `2.1.0`).
- Official PHP client result models: <https://raw.githubusercontent.com/kavenegar/kavenegar-php/master/src/Models/SendResult.php> and <https://raw.githubusercontent.com/kavenegar/kavenegar-php/master/src/Models/AccountInfoResult.php>.
- Official PHP client README: <https://github.com/kavenegar/kavenegar-php>.
- Official Node client README: <https://github.com/kavenegar/kavenegar-node>.
- Third-party, token space limits: <https://github.com/TookanTech/chapaar> (code comments "token10, with 4 space" and "token20, with 8 space").
- Third-party, lookup request shape: <https://gist.github.com/faridfr/ef08120d2323044d1a2d505ad7c1ab9f>.
- Not readable: <https://kavenegar.com/rest.html> (linked from both official READMEs as the full API reference).

## 2. Endpoints

Base URL: `https://api.kavenegar.com`. Path shape: `/v1/{apiKey}/{service}/{method}.json`. The API key is part of the URL path, so a URL must never be logged and a fetch error object must never be kept (ruling P08 R-3). **confirmed (SDK source).**

| Call | Path | HTTP method |
| --- | --- | --- |
| Template send | `/v1/{apiKey}/verify/lookup.json` | `POST` (form body) |
| Account info | `/v1/{apiKey}/account/info.json` | `POST` (no body) |

The official client sends `POST`. A third-party client sends `GET` with a query string for the same path; `POST` with a form body keeps the code and phone number out of URLs.

## 3. `verify/lookup`

### Request parameters

**confirmed (SDK source)** for names and the order in which the client sends them:

| Parameter | Required | Meaning |
| --- | --- | --- |
| `receptor` | yes | Recipient phone number. |
| `template` | yes | Name of the approved template. |
| `token` | yes | First template variable. |
| `token2` | no | Second template variable. |
| `token3` | no | Third template variable. |
| `token10` | no | Tenth template variable; may hold spaces. |
| `token20` | no | Twentieth template variable; may hold spaces. |
| `type` | no | Delivery type (`sms` by default; `call` for a voice call). Not used by the shop. |
| `tag` | no | Free label. Not used by the shop. |

The official client always sends `receptor`, `token`, `token2`, `token3`, `template`, `type` (null when unset) and adds `token10`, `token20` and `tag` only when set. The shop sends `token2`, `token3`, `token10` and `token20` only when defined, in the order `receptor, template, token, token2, token3, token10, token20`.

### Token rules

- `token`, `token2`, `token3`: **no spaces.** The official client sends them unchanged; a third-party client replaces each space with an underscore. The shop replaces every run of whitespace with one zero-width non-joiner (U+200C), which keeps Persian text readable. **unverified** (rule recalled from provider behavior, not read on the official page).
- `token10`: at most **4** spaces. `token20`: at most **8** spaces. **unverified:** third-party package comments only. The backlog (SMS-3) states 5 for `token10`; no source read here confirms 5.
- Variables not defined in the template must be omitted. A template that uses a variable the request lacks is refused (see the error table).
- Template text uses `%token`, `%token2`, `%token3`, `%token10`, `%token20` placeholders.

### Response

Shape **confirmed (Node README sample, PHP `map()`):** for `verify/lookup` the Node README sample shows `entries` as a single object. The `sms/send` samples show an array. The official PHP client `map()` (`KavenegarApi.php`) accepts both: it has an `is_array` branch and an `is_object` branch. So a client must accept both shapes.

```json
{
  "return": { "status": 200, "message": "..." },
  "entries": { "messageid": 0, "cost": 0, "date": 0, "message": "...", "receptor": "...", "sender": "...", "status": 0, "statustext": "..." }
}
```

The array form carries the same fields: `"entries": [ { "messageid": 0, ... } ]`.

- `return.status` is the API result code. `200` means the request was accepted; any other value is a refusal (see the error table). The official client throws an `ApiException` when it is not `200`.
- The field that holds the provider message id is `messageid`. For `verify/lookup` it sits on `entries` itself (object form, Node README sample). When `entries` is an array it sits on the first element. **P08-T2 parser: accept both shapes** (an object, or the first element of an array) and read `messageid` from it. Do not assume `entries[0]`. The id is a number; the shop stores it as a string.
- `entries.status` (or `entries[0].status` in array form) is the delivery state at send time (the Node README sample shows `5`, "sent to the operator"). It is not the API result code.
- A non-`200` HTTP status with a body that is not JSON is reported by the client as an HTTP error.

### Idempotency key

**`verify/lookup` has no client idempotency key.** The official client method takes `receptor`, `token`, `token2`, `token3`, `template`, `type`, `token10`, `token20` and `tag`, and never sends `localid`. `localid` belongs to the plain `sms/send` method, not to `verify/lookup`. **confirmed (SDK source);** the official REST page could not be read to double-check. Consequence: the retry rule of spec U-7 stands (`refused` final, `unreachable` retried, `uncertain` never sent again). No STOP condition was reached.

### `receptor`

The official client examples use the 11-digit local form `09123456789` (both READMEs). The international forms `989123456789` and `+989123456789` are **unverified**. The shop sends the local 11-digit form, which is the canonical stored mobile format.

## 4. `account/info`

Takes no parameters. Result model **confirmed (SDK source):** `remaincredit` (remaining credit), `expiredate` (account expiry, Unix time), `type` (account type). The wrapper is the same `return` / `entries` object as above. The shop uses it only for the health check: a `return.status` of `200` means the key is valid and the service is reachable; the credit value is not logged.

## 5. Error codes (`return.status`)

**unverified:** the official page could not be read. The list is recalled from the provider's status table and must be confirmed. Only the codes that matter to the shop are listed.

| Code | Meaning | Shop outcome |
| --- | --- | --- |
| `200` | Accepted. | `sent` |
| `400` | Incomplete parameters. | `refused` |
| `401` | Account disabled. | `refused` |
| `402` | Operation failed. | `refused` |
| `403` | Invalid API key. | `refused` |
| `404` | Unknown method. | `refused` |
| `405` | Wrong HTTP method (`POST` required). | `refused` |
| `406` | A required parameter is empty. | `refused` |
| `411` | Invalid recipient. | `refused` |
| `414` | Too many recipients. | `refused` |
| `416` | Source IP does not match the service allow-list. | `refused` |
| `418` | Credit is insufficient. | `refused` |
| `422` | Parameters contain invalid characters. | `refused` |
| `424` | Template not found. | `refused` |
| `426` | The account package does not allow the feature. | `refused` |
| `428` | The template needs a variable that the request lacks. | `refused` |
| `431` | Template variable structure is invalid (for example spaces in a token that allows none). | `refused` |
| `432` | A template variable is not found in the template text. | `refused` |
| `451` | Too many calls in a short time. | `refused` |
| `501` | Test account: sending is allowed only to the owner's number. | `refused` |

Outcome mapping follows the refinement of spec U-7: any answer that carries an error code is `refused` (final, the codes are configuration errors); a failed connection or an HTTP `5xx` is `unreachable` (retried); a timeout or a stale claim is `uncertain` (final, never sent again). `451` is rare for a low-volume shop and is treated as `refused` so that no automatic retry can double a message; revisit if rate limiting appears in production.

## 6. Constants for P08-T3

| Constant | Value | Status |
| --- | --- | --- |
| `TOKEN10_MAX_SPACES` | 4 | unverified (third-party package comment; the backlog says 5) |
| `TOKEN20_MAX_SPACES` | 8 | unverified (third-party package comment) |

Ruling P08 R-1: the documentation could not confirm 5, so the plan defaults of 4 and 8 stay, and the P08-T3 test literal keeps 4 spaces. The values are an owner input (spec section 11): confirm them against the template rules in the Kavenegar panel before the templates are submitted for approval. Cost if wrong: one constant and one test literal.

## 7. What to confirm before production

1. Read <https://kavenegar.com/rest.html> and confirm sections 3 to 5 (token rules, status table, `localid` absent from `verify/lookup`).
2. Confirm the `token10` and `token20` space limits in the template editor of the Kavenegar panel.
3. Confirm that each template text is approved by the provider before the template is enabled.
