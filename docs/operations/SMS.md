# SMS

This file records the contract of the Kavenegar SMS provider as far as it could be read, and how the shop sends SMS on `@nexload-sdk/seal` and `@nexload-sdk/sms` (sections 8 to 12). Sections 1 to 7 are provider facts; sections 8 to 12 describe the system as built.

## 1. Sources and confidence

The official REST reference <https://kavenegar.com/rest.html> could not be read on 2026-12-05: every fetch of it failed with `Socket is closed`. The facts below come from the official client libraries and from third-party packages that wrap the same REST API. The adapter in `@nexload-sdk/sms` (`server/adapters/kavenegar.ts`) cites the same page as its source for the status table in section 5 (comment: checked 2026-12-14); this repository did not re-read it. Each fact carries one of two labels:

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

Base URL: `https://api.kavenegar.com`. Path shape: `/v1/{apiKey}/{service}/{method}.json`. The API key is part of the URL path, so a URL must never be logged and a fetch error object must never be kept. **confirmed (SDK source).** The SDK adapter and the credit job (`apps/api/src/modules/sms/credit.job.ts`) both build the URL with the key URL-encoded; the credit job logs only the error name, code and status.

| Call | Path | HTTP method |
| --- | --- | --- |
| Template send | `/v1/{apiKey}/verify/lookup.json` | `POST` (form body) |
| Account info | `/v1/{apiKey}/account/info.json` | `POST` (no body) |

The official client sends `POST`. A third-party client sends `GET` with a query string for the same path. The shop sends `POST` with a form body (`application/x-www-form-urlencoded`) for `verify/lookup`, which keeps the code and phone number out of URLs, and `POST` with no body for `account/info`.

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

The official client always sends `receptor`, `token`, `token2`, `token3`, `template`, `type` (null when unset) and adds `token10`, `token20` and `tag` only when set. The SDK adapter sends `receptor` and `template`, then each of `token`, `token2`, `token3`, `token10`, `token20` that is present and not empty after cleaning (`@nexload-sdk/sms` `server/adapters/kavenegar.ts`). It never sends `type` or `tag`.

### Token rules

- `token`, `token2`, `token3`: **no spaces.** The official client sends them unchanged; a third-party client replaces each space with an underscore. **unverified** (rule recalled from provider behavior, not read on the official page). Two layers shape these tokens. The shop (`apps/cms/src/modules/sms/tokens.util.ts`) joins the words of a plain token with one zero-width non-joiner (U+200C). The SDK adapter then turns control and zero-width characters and `_` into spaces, converts Persian digits to ASCII, and removes all whitespace from `token`, `token2` and `token3`.
- `token10`: at most **5** spaces in the SDK adapter (`MAX_SPACES`), **4** in the shop's own shaping (`TOKEN10_MAX_SPACES`, section 6). `token20`: at most **8** spaces in both. **unverified:** third-party package comments (4 and 8) and the backlog (SMS-3, 5 and 8) disagree on `token10`, and no source read here confirms either. Extra words are dropped, not wrapped.
- A value longer than 100 characters after cleaning is refused by the SDK adapter with `INVALID_TOKENS` before any request. The shop cuts each token to 60 characters first (`TOKEN_MAX_LENGTH`), so the refusal is not expected from shop templates.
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
- The field that holds the provider message id is `messageid`. For `verify/lookup` it sits on `entries` itself (object form, Node README sample). When `entries` is an array it sits on the first element. The SDK adapter reads `entries[0].messageid` and stores it as a string; when `entries` is not an array it records the send without a provider message id (`server/adapters/kavenegar.ts`). The answer counts as accepted only when `return.status` is `200`.
- `entries.status` (or `entries[0].status` in array form) is the delivery state at send time (the Node README sample shows `5`, "sent to the operator"). It is not the API result code.
- A non-`200` HTTP status with a body that is not JSON is reported by the client as an HTTP error.

### Idempotency key

**`verify/lookup` has no client idempotency key.** The official client method takes `receptor`, `token`, `token2`, `token3`, `template`, `type`, `token10`, `token20` and `tag`, and never sends `localid`. `localid` belongs to the plain `sms/send` method, not to `verify/lookup`. **confirmed (SDK source);** the official REST page could not be read to double-check. Consequence: delivery of event messages is at-least-once. A send that times out may have reached the provider and is retried, so a customer can receive a message twice (section 10).

### `receptor`

The official client examples use the 11-digit local form `09123456789` (both READMEs). The international forms `989123456789` and `+989123456789` are **unverified**. The SDK normalizes every receptor to the local 11-digit form (`normalizeReceptor`, `@nexload-sdk/sms` `core/receptor.ts`) before it is stored or sent; a value that is not an Iranian mobile number is not queued (`invalid-receptor`).

## 4. `account/info`

Takes no parameters. Result model **confirmed (SDK source):** `remaincredit` (remaining credit), `expiredate` (account expiry, Unix time), `type` (account type). The wrapper is the same `return` / `entries` object as above. The shop uses only `remaincredit`. `apps/api` reads it every 15 minutes (the first read runs at startup) with the active provider's key, opened from its sealed credentials in memory, and stores a snapshot in the `sms-settings` global through the service operation `sms.recordCredit` (`credit.value`, `credit.readAt`). The admin panel shows the snapshot through the admin operation `sms.getCredit`; it never calls the provider. A failed read is stored as `null`, which the panel shows as unknown (`هنوز خوانده نشده`). The card «پیامک و پرداخت» on the start page of the panel reads the snapshot directly, without that operation, and shows `خوانده نشده است` for a missing one. When the active provider is not Kavenegar, or there is none, nothing is read and the previous snapshot stays. The snapshot is not a health check, and the value is not logged. Source: `apps/api/src/modules/sms/credit.job.ts`, `apps/cms/src/modules/sms/credit.service.ts`, `apps/cms/src/modules/sms/admin.operations.ts`.

## 5. Error codes (`return.status`)

Only `200` is confirmed from the official clients (the PHP client throws for any other status). The classification below is the one in the SDK adapter (`@nexload-sdk/sms`, `server/adapters/kavenegar.ts`, `PERMANENT` and `ACCOUNT`), which cites the official REST page (checked 2026-12-14). Its meanings were not re-read in this repository. A code in none of the sets is transient.

| Code | Class | Stored result |
| --- | --- | --- |
| `200` | Accepted. | `sent` |
| `400`, `406`, `413`, `420`, `422`, `428`, `431`, `607` | Invalid tokens (`420`: links are not allowed; `431`: template variable structure, for example spaces). | message `failed`, code `INVALID_TOKENS` |
| `411` | Invalid receptor. | message `failed`, code `INVALID_RECEPTOR` |
| `424`, `432` | Unknown template (`432`: the template was defined without a `%token`). | message `failed`, code `TEMPLATE_UNKNOWN` |
| `401`, `403`, `407`, `416`, `418`, `426`, `429`, `501` | Account problem: API key, disabled service, IP restriction (`416`, `429`), credit (`418`), package (`426`), test account (`501`). | held: the message waits for an admin to fix the setup; no try is spent |
| any other status, a non-JSON body, a network error | Transient (`402`, `409` and `451`, the rate limit, fall here). | retried with backoff (section 10) |

A `200` HTTP answer whose body is not Kavenegar's JSON is not a delivery: the adapter takes the HTTP status as the code and the message is retried.

## 6. Constants

| Constant | Value | Where | Status |
| --- | --- | --- | --- |
| `TOKEN10_MAX_SPACES` | 4 | `apps/cms/src/modules/sms/tokens.util.ts` | unverified (third-party package comment) |
| `TOKEN20_MAX_SPACES` | 8 | `apps/cms/src/modules/sms/tokens.util.ts` | unverified (third-party package comment) |
| `TOKEN_MAX_LENGTH` | 60 | `apps/cms/src/modules/sms/tokens.util.ts` | shop choice |
| `token10` spaces | 5 | SDK adapter `MAX_SPACES` | unverified; the shop cuts at 4 before the adapter sees the value |
| `token20` spaces | 8 | SDK adapter `MAX_SPACES` | unverified |
| token length | 100 | SDK adapter `MAX_TOKEN_LENGTH` | refused above it |

The space limits are an owner input: confirm them against the template rules in the Kavenegar panel before the templates are submitted for approval. Cost if wrong: the two shop constants and their test literals.

## 7. What to confirm before production

1. Read <https://kavenegar.com/rest.html> and confirm sections 3 to 5 (token rules, status table, `localid` absent from `verify/lookup`).
2. Confirm the `token10` and `token20` space limits in the template editor of the Kavenegar panel.
3. Confirm that each template text is approved by the provider before the template is enabled.
4. Confirm that the provider accepts the templates of `back-in-stock`, `admin-low-stock` and `admin-new-inquiry` without a `%token` placeholder. The shop always sends `token` (a dash when the text does not use it), and the adapter treats `432` as an unknown template.

## 8. Ownership and the two paths

`apps/cms` owns SMS state: the providers (`sms-providers`), the queue and log (`sms-messages`), the settings global and the daily limit, through `smsPlugin` (`apps/cms/src/modules/sms/sms-plugin.config.ts`). `apps/api` owns every call to the provider: it runs `createSmsServer` (`apps/api/src/modules/sms/shop.service.ts`) with the Kavenegar and mock adapters and talks to the CMS through the SDK's `smsContract` operations, authenticated with `SMS_SERVICE_TOKEN`. The CMS makes no outbound SMS call. Provider credentials are sealed with the CMS public key and opened only by the API (section 9). No SMS is sent inside a database transaction.

The templates are one shared module, `packages/contracts/src/modules/sms/templates.constants.ts` (24 keys, section 11). It holds the keys and the tokens; the message texts exist only in the Kavenegar panel and in section 11. Each key is its own Kavenegar `pattern` and its own mock template name. Only `otp` is `sensitive`.

| Path | Used for | How it sends | Result |
| --- | --- | --- | --- |
| Direct | Every code (`otp`): login, password reset, and the two codes of an account change | `auth.requestOtp` or `auth.requestIdentityCode` / `auth.requestPhoneChange` (CMS) creates the challenge and returns the code to `apps/api` over the service RPC, never to the browser. `apps/api` calls `smsServer.sendNow` once and waits for the provider's answer. No queue and no retry: a code must arrive in seconds. | `sent`, `skipped` or `failed`. On `failed` the API calls `auth.cancelChallenge`, which deletes the challenge, and answers `SMS_DELIVERY_FAILED`. |
| Queued | Every event message to a customer or to an admin, the back-in-stock message, the notice about a changed account, the failing alert and the admin test send | The CMS calls `enqueueSms` on the request's transaction, so a rolled-back write leaves no message. The API worker (`smsServer.worker`, every 10 seconds) claims due messages, sends them one at a time and reports each result. | `sms-messages` status `queued`, `claimed`, `sent` or `failed`. |

Login-code result details (`apps/api/src/modules/auth/_login-code.service.ts`):

- `sent`: the provider accepted the code.
- `skipped`: the CMS returned no code (test OTP mode), or there is no active provider and `NODE_ENV` is not `production`.
- `failed`: every other error, including no active provider in production.

The login code is not stored in the clear in `sms-messages`: `otp` is a `sensitive` template, so an immediate send stores `[redacted]` in place of the token, and the message cannot be retried from the admin.

The master switch and the event switches (section 9) gate event messages only. Two templates have no switch: `otp` is sent whenever a provider is active, and `account-changed` is always queued. A thief who changes an account must not be able to do it in silence.

With no active provider the worker claims nothing to send and event messages stay `queued`; they go out once a provider is activated. Event messages have no time to live; only `otp` has one (10 minutes, the SDK default for a `sensitive` template).

**Test OTP mode.** With `CMS_TEST_OTP_ENABLED=true` the CMS sends no login-code SMS: every code is `111111` (login, password reset and account change), and the CMS returns no code to send, so the API answers `skipped` in any `NODE_ENV`, production included. Each such request logs `auth.login_code.test_mode_used` at `warn`. The 60-second and daily limits still apply. Use it only on a test environment: on the public site anyone could sign in to any account.

### Codes of an account change

To change the phone or the password, a signed-in customer first proves who they are, with the current password or with a code to the current number (`confirm-identity`). A new number is proved with a second code, sent to that number (`change-phone`). Both use the `otp` template, so these customers also read the text of the login code. A customer gets at most 5 codes per hour for each of the two purposes, whatever the phone. After the change the CMS queues `account-changed` to the number the account had before it. That message ignores the switches and the daily limit, but it counts in the daily count of the phone.

### Daily limit per phone

The CMS refuses a code with `RATE_LIMITED` when a challenge for the phone and purpose was created in the last 60 seconds, or when the phone reached `dailyLimitPerPhone` in the last 24 hours. The count (`apps/cms/src/modules/sms/phone-count.service.ts`) is the sum of:

- the `auth-challenges` rows for the phone (one per requested code, of every purpose), and
- the `sms-messages` rows for the receptor that are not `failed` and whose template is not `otp`.

A failed login-code send is not counted: the API deletes the challenge, and `otp` rows of `sms-messages` are never counted (the challenge already stands for the code, so counting both would charge one code twice). A failed event message is not counted either. A login code counts for every phone, admin phones included. Event messages to an admin phone skip the limit. When the limit stops an event message the projector logs `sms.daily_limit.reached` and queues nothing.

## 9. Settings and environment

Admin-editable values live in the `sms-settings` global. The provider and its key live in the `sms-providers` collection, not in the global.

| Setting | Meaning | Default |
| --- | --- | --- |
| Enabled | Master switch for event messages and the failing alert. Off: none are queued. | off |
| Switch per event | One per template key (section 11), except `otp` and `account-changed`. Off: that event queues nothing. | off |
| Admin phones | Receivers of the `admin-*` alerts (at most 10). | empty |
| Daily limit per phone | Codes and event messages per phone in 24 hours (1 to 100). A back-in-stock message goes out only below half of it. | 10 |
| Remaining credit | Read-only snapshot the API stores every 15 minutes (section 4). | empty |
| Test send | Admin action: queues the `admin-sms-failing` template with a count of 0 to one number. It does not read the master switch or the event switch, and the answer is `queued` or `invalid-receptor`. | none |

Provider (`sms-providers`): an admin creates a provider with a type (`kavenegar` or `mock`), a title, an optional `sender` line and the credentials (`apiKey` for Kavenegar). The browser seals the credentials with the CMS public key; the CMS stores only the sealed token and no read returns it. Exactly one provider is active; activating one deactivates the others. Activation is refused (`PROVIDER_UNMAPPED`) when a template has no mapping for the provider's type; every template maps both types. The `mock` type stays in the CMS schema in every environment, because it is part of the `sms-providers.type` enum. The API registers the `mock` adapter, which records sends in memory without a network call, only when `NODE_ENV` is not `production` (`apps/api/src/modules/sms/_provider-adapters.util.ts`). In production an active mock provider sends nothing: the API finds no adapter for it (`PROVIDER_UNMAPPED`), so login codes fail and queued messages are retried until they fail. Never activate it there.

Environment (`apps/cms/.env.example`, `apps/api/.env.example`):

| Variable | App | Meaning |
| --- | --- | --- |
| `NEXLOAD_SEAL_PUBLIC_KEY` | CMS | X25519 public key (SPKI PEM) that seals SMS and payment credentials. |
| `NEXLOAD_SEAL_PRIVATE_KEY` | API only | The matching private key (PKCS#8 PEM). Never give it to the CMS. |
| `SMS_SERVICE_TOKEN` | CMS and API | Shared bearer token for the SMS operations (at least 32 characters, the SDK rule). |
| `CMS_TEST_OTP_ENABLED` | CMS | Test environments only (section 8). |

The provider host is the fixed `https://api.kavenegar.com`. There is no on/off environment variable and no provider key in the environment.

## 10. Retry rule

The worker (`createSmsServer(...).worker`) sends each claimed message once per pass and reports the result to the CMS. Shop settings: `retry.maxTries` 5, `retry.baseDelayMs` 60 000, `retry.maxDelayMs` 3 600 000 (`sms-plugin.config.ts`); the worker interval is 10 seconds (`apps/api/src/index.ts`); the provider timeout is the SDK default of 5 seconds.

| Result | When | Next state | Retried |
| --- | --- | --- | --- |
| `sent` | The provider answered `200` in its own `return.status`. | `sent` | no |
| permanent refusal | The codes of section 5 that name tokens, receptor or template. | `failed` with the code in `lastError` | no |
| transient error or timeout | A network error, a timeout, or any code not listed in section 5. | `queued` again after `60 s x 2^(tries-1)`, at most 1 hour | yes, until 5 tries; the fifth failure is `failed` |
| account problem | The account codes of section 5, and a sealed credential that cannot be opened (`INVALID_CREDENTIALS`, `SEAL_INVALID`, `SEAL_KEY_UNKNOWN`). | held: `queued` again with a backoff of at most 10 minutes; no try is spent | until an admin fixes the setup or switches provider |

Delivery is at-least-once: a timed-out send may have reached the provider and is sent again, and a worker whose lease ran out can send a message another worker also sends. An admin can retry a `failed` message from the `sms-messages` list (`POST /api/sms-messages/:id/retry`); a `sensitive` or expired message cannot be retried.

**Failing alert.** The `smsHealth` CMS job (every minute, queue `commerce-notifications-sms`) counts `sms-messages` that became `failed` in the last 15 minutes, `admin-sms-failing` excluded. At 5 or more, and only when the master switch and the `admin-sms-failing` switch are on, it queues one `admin-sms-failing` message per admin phone, once per 15-minute window (dispatch key `sms-failing:<bucket>:<phone>`). The same job logs the queue backlog (`cms.queue.backlog`, message `Commerce queue backlog snapshot`) with the counts of `queued`, `claimed` and `failed` messages and of pending outbox events.

**Event projection.** The notification projector (CMS, queue `commerce-notifications`) turns each outbox event into messages. A dispatch key row in `sms_dispatch_keys` (`ON CONFLICT DO NOTHING`) makes a replayed event queue nothing. A new-inquiry alert goes to each admin phone at most once per hour.

**Back in stock.** The `sendStockAlerts` CMS job (every minute, queue `commerce-notifications`) reads the waiting rows of `stock-alerts` whose variant can be bought again. It looks at the stock, not at events, so every way in which units come back is covered.

- One run queues at most 50 messages, and for one variant no more messages than it has units. The customer who waits longest is first. Nothing is reserved: while units are left, the next run writes to the next customers.
- A message goes out only while the daily count of the phone is below half of the daily limit (at least 1), so an alert never uses up the login codes. Otherwise the row is tried again after an hour.
- `notified` means that the message was queued. While the master switch or the `back-in-stock` switch is off, the rows keep waiting, and the shop offers no new alert on the product page.

## 11. Templates

Register one template per key, with the key as its name. The texts are drafts; the provider must approve each one. A changed text is safe while its variables stay the same. Variables are `%token`, `%token2`, `%token3`, `%token10` and `%token20`. `token`, `token2` and `token3` hold no spaces; `token10` and `token20` hold a limited number of spaces (section 6). An empty value is sent as `-`. The source writes `\n` for a line break; which form the provider accepts is not recorded, so use a real line break in the template editor.

### Customer templates

| Key | Event | Tokens | Draft text |
| --- | --- | --- | --- |
| `otp` | Every code: login, sign-up, password reset, account change (direct path, not a notification) | `token` = code | کلاهت‌باکس\nکد ورود شما: %token |
| `order-placed` | Order created, waiting for payment | `token` = order number | کلاهت‌باکس\nسفارش %token ثبت شد. برای نهایی شدن، پرداخت را کامل کنید. |
| `payment-confirmed` | Payment captured and booked (`payment.verified`, succeeded) | `token` = order number | کلاهت‌باکس\nپرداخت سفارش %token تأیید شد. |
| `order-processing` | Staff started preparation | `token` = order number | کلاهت‌باکس\nسفارش %token در حال آماده‌سازی است. |
| `order-shipped` | Order handed to the carrier | `token` = order number, `token2` = tracking code, `token10` = carrier | کلاهت‌باکس\nسفارش %token با %token10 ارسال شد.\nکد رهگیری: %token2 |
| `order-delivered` | Order delivered | `token` = order number | کلاهت‌باکس\nسفارش %token تحویل شد. نظر شما برای ما مهم است. |
| `order-cancelled` | Order cancelled | `token` = order number | کلاهت‌باکس\nسفارش %token لغو شد. |
| `order-expired` | Payment deadline passed | `token` = order number | کلاهت‌باکس\nمهلت پرداخت سفارش %token تمام شد و سفارش لغو شد. |
| `payment-not-accepted` | A captured payment the order could not take, or a wrong amount (`payment.rejected`, `docs/operations/PAYMENTS.md` section 2) | `token` = order number | کلاهت‌باکس\nپرداخت سفارش %token ثبت نشد. مبلغ به‌صورت خودکار به حساب شما برمی‌گردد. |
| `refund-issued` | Refund settled by an admin, or recorded while a return is closed (`refund.settled`) | `token` = order number, `token2` = amount in Toman | کلاهت‌باکس\nمبلغ %token2 تومان بابت سفارش %token به حساب شما بازگردانده شد. |
| `custom-order-deposit-paid` | Custom-order deposit paid (`custom-order.deposit-paid`) | `token` = custom-order number | کلاهت‌باکس\nسفارش اختصاصی %token ثبت شد. |
| `custom-order-balance-ready` | Custom order ready for balance payment | `token` = custom-order number, `token2` = balance in Toman | کلاهت‌باکس\nسفارش اختصاصی %token آماده است. باقی‌مانده: %token2 تومان |
| `custom-order-shipped` | Custom order handed to the carrier | `token` = custom-order number, `token2` = tracking code, `token10` = carrier | کلاهت‌باکس\nسفارش اختصاصی %token با %token10 ارسال شد.\nکد رهگیری: %token2 |
| `return-approved` | An admin approved a return request (`return.decided`) | `token` = order number | کلاهت‌باکس\nدرخواست بازگرداندن کالای سفارش %token تأیید شد. پاسخ فروشگاه را در صفحه سفارش بخوانید. |
| `return-rejected` | An admin rejected a return request (`return.decided`) | `token` = order number | کلاهت‌باکس\nدرخواست بازگرداندن کالای سفارش %token رد شد. دلیل آن را در صفحه سفارش بخوانید. |
| `back-in-stock` | A variant the customer waits for can be bought again (section 10) | `token` = `-`, `token10` = product title, `token20` = variant title | کلاهت‌باکس\n%token10، مدل %token20 دوباره موجود شد. این پیام به معنی رزرو کالا نیست. |
| `account-changed` | The password or the phone of the account changed; sent to the number before the change | `token` = `رمز` or `شماره` | کلاهت‌باکس\n%token ورود به حساب شما تغییر کرد. اگر این کار شما نبود، فوری با پشتیبانی تماس بگیرید. |

`order-shipped` sends the order tracking code as `token2`. An order without a code (a carrier that needs none, such as pickup, or an order shipped without one) sends `-`.

### Admin templates

| Key | Event | Tokens | Draft text |
| --- | --- | --- | --- |
| `admin-new-order` | A payment was captured for an order (`payment.verified`) | `token` = order number, `token2` = amount in Toman | سفارش جدید %token\nمبلغ: %token2 تومان |
| `admin-order-cancelled` | A paid order was cancelled (`order.cancelled`, only when a payment had been captured) | `token` = order number | سفارش %token لغو شد. |
| `admin-refund-required` | A refund record was opened | `token` = order number, `token2` = amount in Toman | سفارش %token نیاز به بازگشت وجه دارد.\nمبلغ: %token2 تومان |
| `admin-low-stock` | A sale took the stock of a model to `commerce-policy.inventory.lowStockThreshold` or below (`inventory.low-stock`; at most once per day for each model and admin phone; a number that staff type in the panel sends nothing) | `token` = `-`, `token10` = product and variant title, `token2` = quantity left | موجودی %token10 به %token2 عدد رسید. |
| `admin-sms-failing` | Repeated delivery failures | `token` = failed count | ارسال %token پیامک ناموفق بود. تنظیمات پیامک را بررسی کنید. |
| `admin-new-inquiry` | Contact or supplier form submitted (at most once per hour per admin phone) | `token` = `-`, `token10` = sender name | پیام جدید از %token10 در فرم سایت ثبت شد. |
| `admin-new-return` | A customer asked to return an item (`return.requested`) | `token` = order number | درخواست بازگرداندن کالا برای سفارش %token ثبت شد. |

Not in the list: marketing messages.

## 12. Operator setup

The project is not in production. Any deployed database from before the SDK adoption must be dropped and recreated: the migrations were rebuilt as one baseline, `apps/cms/src/migrations/20261227_162407_baseline.ts` (see `docs/operations/V2-RELEASE.md`). No data is carried over, so no provider key or template setting survives.

1. **Generate the seal key pair once** (X25519, from `apps/api/.env.example`):

   ```bash
   openssl genpkey -algorithm X25519 -out seal-private.pem
   openssl pkey -in seal-private.pem -pubout -out seal-public.pem
   ```

   Set `NEXLOAD_SEAL_PUBLIC_KEY` on the CMS and `NEXLOAD_SEAL_PRIVATE_KEY` on the API only. SMS and payment use the same pair; they seal under different purposes, so a value sealed for one does not open as the other.
2. Set `SMS_SERVICE_TOKEN` to the same random value (at least 32 characters) on the CMS and the API.
3. Complete section 7, items 1 and 2: confirm the status table and the `token10` and `token20` space limits.
4. Sign in to the Kavenegar panel, open the template (verify) section, and create one template for each key in section 11. Use the key as the template name: the shop maps every key to the pattern of the same name and has no per-event template setting.
5. Paste the draft text, keeping the `%token` placeholders exactly as listed. A template with a variable the request lacks is refused (`428`, a permanent failure). Submit each template for approval; an unapproved template is refused (`424`).
6. In the admin panel create a provider in `sms-providers`: type `kavenegar`, a title, the API key as credentials (sealed in the browser), then activate it. The key must be entered again after the baseline reset and after any change of the seal key pair.
7. Open the SMS settings global: add the admin phones, check the daily limit, turn on the master switch and the `admin-sms-failing` switch.
8. Use Test send to queue one message (the `admin-sms-failing` template with a count of 0) to your own number. The API worker sends it within about 10 seconds. Check the `sms-messages` list for the `sent` row and the remaining credit line in the global (it fills within 15 minutes of the API start). Then enable the other events, the return and back-in-stock events included, one at a time while watching the `Commerce queue backlog snapshot` logs for failed counts.
