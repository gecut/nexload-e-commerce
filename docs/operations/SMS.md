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

Takes no parameters. Result model **confirmed (SDK source):** `remaincredit` (remaining credit), `expiredate` (account expiry, Unix time), `type` (account type). The wrapper is the same `return` / `entries` object as above. The shop uses only `remaincredit`: it feeds the read-only credit line in the SMS settings global (admin operation `sms.getCredit`). It is not a health check. When the call fails the credit is shown as unknown; the value is not logged.

## 5. Error codes (`return.status`)

**Only `200` is sourced.** Every other code below is **unverified**. The official REST page <https://kavenegar.com/rest.html> could not be read (see section 1), and no readable primary or SDK source lists the REST status table. The meanings were recalled from memory by P08-T1 and are not evidence. They were re-checked on 2026-12-05 against these sources and none of them contains the table:

- <https://raw.githubusercontent.com/kavenegar/kavenegar-php/master/src/Exceptions/ApiException.php>, `BaseRuntimeException.php` and `HttpException.php` (the PHP client keeps no message or code list; it throws `ApiException` for any `return.status` other than `200`).
- The READMEs of `kavenegar-php`, `kavenegar-node`, `kavenegar-python`, `kavenegar-go`, `kavenegar-dotnet`, `kavenegar-ruby`, `kavenegar-laravel` and `kavenegar-wordpress` on GitHub, and the sources `kavenegar.js` (Node), `kavenegar.py` (Python) and `errors.go` (Go): none lists status codes.
- <https://raw.githubusercontent.com/kavenegar/kavenegar_en/master/index.html>: the public English documentation mirror has examples only.
- The `MetaCode` enums of `kavenegar-java` and `Kavenegar.Core` (codes 99 to 116, for example `101` invalid API key, `104` not enough credit): a different code space used by the older SOAP and send-status API. They do not confirm the REST codes and the shop does not use them.
- Web archive copies of the REST page answered `429` and a web search found no Kavenegar page.

The shop does not branch on the meaning of a code: any answer with a `return.status` other than `200` is `refused` and the code is stored in `providerStatus`. A wrong meaning below therefore changes only this table, not the behavior. Confirm each row on the official page before relying on it (section 7).

| Code | Meaning (unverified, from memory) | Status | Shop outcome |
| --- | --- | --- | --- |
| `200` | Accepted. | confirmed (PHP client: any other status throws) | `sent` |
| `400` | Incomplete parameters. | unverified | `refused` |
| `401` | Account disabled. | unverified | `refused` |
| `402` | Operation failed. | unverified | `refused` |
| `403` | Invalid API key. | unverified | `refused` |
| `404` | Unknown method. | unverified | `refused` |
| `405` | Wrong HTTP method (`POST` required). | unverified | `refused` |
| `406` | A required parameter is empty. | unverified | `refused` |
| `411` | Invalid recipient. | unverified | `refused` |
| `414` | Too many recipients. | unverified | `refused` |
| `416` | Source IP does not match the service allow-list. | unverified | `refused` |
| `418` | Credit is insufficient. | unverified | `refused` |
| `422` | Parameters contain invalid characters. | unverified | `refused` |
| `424` | Template not found. | unverified | `refused` |
| `426` | The account package does not allow the feature. | unverified | `refused` |
| `428` | The template needs a variable that the request lacks. | unverified | `refused` |
| `431` | Template variable structure is invalid (for example spaces in a token that allows none). | unverified | `refused` |
| `432` | A template variable is not found in the template text. | unverified | `refused` |
| `451` | Too many calls in a short time. | unverified | `refused` |
| `501` | Test account: sending is allowed only to the owner's number. | unverified | `refused` |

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

## 8. Ownership and the two paths

`apps/cms` owns every SMS, the login code included. `apps/api` sends no SMS: it keeps rate limiting and abuse protection for the login-code route and calls the CMS operation `auth.requestOtp`, which returns the challenge token, the expiry and a delivery result, never the code. Every message is a Kavenegar template send (`verify/lookup`, section 3). No SMS is sent inside a database transaction.

| Path | Used for | How it sends | Result |
| --- | --- | --- | --- |
| Direct | Login code (`otp`) | `auth.requestOtp` creates the challenge, then calls the provider client once, after the challenge commit. No queue, no retry: a code must arrive in seconds. | `sent`, `skipped` (not production only) or `failed`. On `failed` the challenge is deleted and the API answers `SMS_DELIVERY_FAILED`. |
| Queued | Every event message to a customer or to an admin | The outbox projector creates a `notification-deliveries` row per message (with `templateKey` and `tokens`). The delivery job (queue `commerce-notifications-sms`, every minute) claims rows with `FOR UPDATE SKIP LOCKED` and calls the provider client. | The row ends `sent`, `failed` or `uncertain`, or waits for a retry. |

A skipped message (switch off, no template, no key) is never sent. In production a skipped login code is a failure; a queued event is recorded as `failed` with `SMS_SKIPPED_<REASON>`.

**Test OTP mode.** With `CMS_TEST_OTP_ENABLED=true` the CMS sends no login-code SMS: every login and password-reset code is `111111`, and `auth.requestOtp` answers `skipped` in any `NODE_ENV`, production included. Each such request logs `auth.login_code.test_mode_used` at `warn`. The 60-second and daily limits still apply. Use it only on a test environment: on the public site anyone could sign in to any account.

## 9. Settings

All values live in the `sms-settings` global (admin panel). The environment holds only the two secrets of the Environment line below.

| Setting | Meaning | Default |
| --- | --- | --- |
| Enabled | Master switch. Off: nothing is sent. | off |
| Provider API key | Write-only. Sealed with `SMS_SETTINGS_ENCRYPTION_KEY`; the admin sees the last 4 characters. Read by the CMS runtime only. When the field is empty the CMS falls back to `COMMERCE_SMS_API_KEY`. | empty |
| Template name per event | The provider template name. Clearing it stops that event. | the template key |
| Switch per event | One per row of the tables in section 11. | off |
| Admin phones | Receivers of the `admin-*` alerts (at most 10). | empty |
| Daily limit per phone | Login codes and event messages per phone in 24 hours (1 to 100). | 10 |
| Test send, remaining credit | Admin actions on the global: send a test message to one number; read the credit from `account/info`. | none |

Environment: `SMS_SETTINGS_ENCRYPTION_KEY` (required, at least 32 characters; changing it makes a stored key unreadable and the CMS then logs `sms.settings.key_unreadable` and falls back to `COMMERCE_SMS_API_KEY`), `COMMERCE_SMS_API_KEY` (optional fallback). The provider host is the fixed `https://api.kavenegar.com`; tests inject a base URL or a fetch into the client. The earlier on/off switch, the delivery URL and its authorization variable (all three `COMMERCE_SMS_*`), and the `OTP_DELIVERY_*` pair of `apps/api`, no longer exist.

## 10. Retry rule

A send result is one of four kinds. The provider client reports it; the delivery job maps it to the next state of the row.

| Result | When | Next state | Retried |
| --- | --- | --- | --- |
| `sent` | The provider answered `200`. | `sent` | no |
| `refused` | The provider answered with an error code (section 5). The codes are configuration errors. | `failed`, `lastError` `SMS_PROVIDER_REFUSED_<code>`, `providerStatus` the code | no, final |
| `unreachable` | No response was received because the connection failed, or the provider answered `5xx`. | back to `pending` with a delay, `lastError` `SMS_PROVIDER_UNREACHABLE` | yes, by the retry policy |
| `uncertain` | The request timed out (5 seconds), or a claim went stale (5 minutes) and may already have reached the provider. | `uncertain`, `lastError` `SMS_DELIVERY_UNCERTAIN` | never, so no customer gets two messages |

Retry policy for `unreachable`: first retry after 1 minute, doubling each time up to 1 hour, at most 5 attempts; after the last attempt the row is `failed`. `verify/lookup` has no idempotency key (section 3), so only `unreachable` may be sent again: it is the one result where the provider cannot have received the request. A `failed` or `uncertain` row is never resent automatically. When at least 5 deliveries failed within 15 minutes, the job queues one `admin-sms-failing` message per admin phone (once per 15-minute window).

## 11. Templates

The texts are drafts; the provider must approve each one. Variables are `%token`, `%token2`, `%token3`, `%token10` and `%token20`. `token`, `token2` and `token3` hold no spaces; `token10` and `token20` hold a limited number of spaces (section 6). An empty value is sent as `-`. The source writes `\n` for a line break; which form the provider accepts is not recorded, so use a real line break in the template editor.

### Customer templates

| Key | Event | Tokens | Draft text |
| --- | --- | --- | --- |
| `otp` | Login or sign-up code (direct path, not a notification) | `token` = code | کلاهت‌باکس\nکد ورود شما: %token |
| `order-placed` | Order created, waiting for payment | `token` = order number | کلاهت‌باکس\nسفارش %token ثبت شد. برای نهایی شدن، پرداخت را کامل کنید. |
| `payment-confirmed` | Payment verified | `token` = order number | کلاهت‌باکس\nپرداخت سفارش %token تأیید شد. |
| `order-processing` | Staff started preparation | `token` = order number | کلاهت‌باکس\nسفارش %token در حال آماده‌سازی است. |
| `order-shipped` | Order handed to the carrier | `token` = order number, `token2` = tracking code, `token10` = carrier | کلاهت‌باکس\nسفارش %token با %token10 ارسال شد.\nکد رهگیری: %token2 |
| `order-delivered` | Order delivered | `token` = order number | کلاهت‌باکس\nسفارش %token تحویل شد. نظر شما برای ما مهم است. |
| `order-cancelled` | Order cancelled | `token` = order number | کلاهت‌باکس\nسفارش %token لغو شد. |
| `order-expired` | Payment deadline passed | `token` = order number | کلاهت‌باکس\nمهلت پرداخت سفارش %token تمام شد و سفارش لغو شد. |
| `payment-not-accepted` | The callback refused to verify a payment (replaces the type `payment-late-confirmed`) | `token` = order number | کلاهت‌باکس\nپرداخت سفارش %token ثبت نشد. مبلغ به‌صورت خودکار به حساب شما برمی‌گردد. |
| `refund-issued` | Refund recorded | `token` = order number, `token2` = amount in Toman | کلاهت‌باکس\nمبلغ %token2 تومان بابت سفارش %token به حساب شما بازگردانده شد. |
| `custom-order-deposit-paid` | Custom-order deposit verified | `token` = custom-order number | کلاهت‌باکس\nسفارش اختصاصی %token ثبت شد. |
| `custom-order-balance-ready` | Custom order ready for balance payment | `token` = custom-order number, `token2` = balance in Toman | کلاهت‌باکس\nسفارش اختصاصی %token آماده است. باقی‌مانده: %token2 تومان |
| `custom-order-shipped` | Custom order handed to the carrier | `token` = custom-order number, `token2` = tracking code, `token10` = carrier | کلاهت‌باکس\nسفارش اختصاصی %token با %token10 ارسال شد.\nکد رهگیری: %token2 |

`order-shipped` sends the order tracking code as `token2`. An order without a code (a carrier that needs none, such as pickup, or an order shipped before phase 09) sends `-`.

### Admin templates

| Key | Event | Tokens | Draft text |
| --- | --- | --- | --- |
| `admin-new-order` | A paid order arrived | `token` = order number, `token2` = amount in Toman | سفارش جدید %token\nمبلغ: %token2 تومان |
| `admin-order-cancelled` | A paid order was cancelled | `token` = order number | سفارش %token لغو شد. |
| `admin-refund-required` | A refund record was opened | `token` = order number, `token2` = amount in Toman | سفارش %token نیاز به بازگشت وجه دارد.\nمبلغ: %token2 تومان |
| `admin-low-stock` | Stock reached the alert level | `token10` = product name, `token2` = quantity | موجودی %token10 به %token2 عدد رسید. |
| `admin-sms-failing` | Repeated delivery failures | `token` = failed count | ارسال %token پیامک ناموفق بود. تنظیمات پیامک را بررسی کنید. |
| `admin-new-inquiry` | Contact or supplier form submitted | `token10` = sender name | پیام جدید از %token10 در فرم سایت ثبت شد. |

Not in the list: marketing messages and back-in-stock messages.

## 12. Creating the templates at the provider

1. Complete section 7, items 1 and 2: confirm the status table and the `token10` and `token20` space limits.
2. Sign in to the Kavenegar panel, open the template (verify) section, and create one template for each key in section 11. Use the key as the template name, so the default of the setting matches. A different name needs the same name in the setting.
3. Paste the draft text, keeping the `%token` placeholders exactly as listed. Use only the variables listed for that key; a template with an unlisted variable is refused (`428`).
4. Submit each template for approval and wait for the provider to approve it. An unapproved template is refused (`424`).
5. In the admin panel open the SMS settings global. Enter the provider key (the field shows the last 4 characters after saving), check the template name of every event, and enter the admin phones.
6. Turn on the master switch and the `admin-sms-failing` event switch. Test send goes through the same send plan as every message, so it is skipped while the master switch, that event switch, its template name or the key is missing (the answer is then `skipped`).
7. Use Test send to send one message (the `admin-sms-failing` template with a count of 0) to your own number, and check the remaining credit line in the global. Then enable the other events one at a time while watching the `Commerce queue backlog snapshot` logs for failed counts.
