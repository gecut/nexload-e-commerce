# Statistics (Umami)

Visitor statistics run on a self-hosted [Umami](https://docs.umami.is). They are optional: without the two variables of section 1 the storefront loads no script and sends nothing.

Umami answers "how many people looked, and how many went on to buy". It is not the source for sales. Sales figures come from the panel, which reads the orders and payments. Umami always shows less, because some browsers block it.

## 1. Configuration

| Variable                       | Where                   | Meaning                                                                        |
| ------------------------------ | ----------------------- | ------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_UMAMI_URL`        | Build of the web image  | Public address of Umami, such as `https://stats.example.com`. No `/script.js`. |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Build of the web image  | The website id (UUID) from the Umami panel.                                    |
| `COMPOSE_PROFILES`             | Dokploy Environment tab | `analytics` runs the Umami container of `docker-compose.prod.yml`.             |
| `UMAMI_DATABASE_URL`           | Dokploy Environment tab | PostgreSQL address of the database of Umami. Secret.                           |
| `UMAMI_APP_SECRET`             | Dokploy Environment tab | Signs the Umami sessions. Generate it with `openssl rand -hex 32`. Secret.     |

The two `NEXT_PUBLIC_` values are written into the browser code when the web image is built. A change in Dokploy alone has no effect: build the image again. A value that is not an http(s) address or not a UUID stops the build.

One website id belongs to one shop. Two shops with the same id would show up as one. A second shop therefore needs its own web image, built with its own id. One Umami can hold the websites of many shops.

## 2. Set-up, one time

The Umami container may use up to 512 MB of memory. Check first that the server has it free.

1. In Dokploy, create a new PostgreSQL database for Umami (version 12.14 or later). Do not use the database of the shop.
2. In the Environment tab of the shop stack, set `COMPOSE_PROFILES=analytics`, `UMAMI_DATABASE_URL` and `UMAMI_APP_SECRET`. Deploy. Umami creates its tables when it starts.
3. In Dokploy, add a domain for the service `umami`, port `3000`, with HTTPS. Use a subdomain of the shop, such as `stats.example.com`.
4. Open the domain at once and sign in with the user `admin` and the password `umami`. **Change this password before anything else.** Everyone knows it.
5. In Umami, add a website. Enter the name and the domain of the shop. Copy the website id.
6. In GitHub, open Settings, Secrets and variables, Actions, Variables. Add `NEXT_PUBLIC_UMAMI_URL` and `NEXT_PUBLIC_UMAMI_WEBSITE_ID`.
7. Run the workflow "Build and Publish Containers", and wait for the deployment.
8. Open the shop in a browser without an ad blocker, look at a product, and check in Umami that the visit and the event `view-product` appear.

Leave `TRACKER_SCRIPT_NAME` and `COLLECT_API_ENDPOINT` of Umami unset. The storefront loads `/script.js`.

An Umami that already runs elsewhere works too: skip steps 1 to 4 and leave `COMPOSE_PROFILES` empty.

To turn statistics off, delete the two GitHub variables and build the web image again. Then empty `COMPOSE_PROFILES`.

## 3. What is sent

Every page view sends the cleaned address of the page, the address it came from, the language of the browser, the screen size, the host name of the shop and the website id. Four events add numbers:

| Event            | When                                                                 | Data                              |
| ---------------- | -------------------------------------------------------------------- | --------------------------------- |
| `view-product`   | A product page is opened, also a sold-out one                        | `productId`                       |
| `add-to-cart`    | The shop accepted "add to cart" on the product page                  | `productId`, `quantity`, `amount` |
| `begin-checkout` | The checkout opens with something in the cart; each visit counts     | `itemCount`, `amount`             |
| `purchase`       | The payment result page, when the server says the shop order is paid | `itemCount`, `amount`             |

`amount` is in Toman. In `begin-checkout` it is the goods alone; in `purchase` it is what the customer paid, with delivery and after a discount code. `itemCount` is the number of pieces.

For a funnel, make a funnel report in Umami with the four events in the order of the table.

How `purchase` works:

- The page asks the shop for the order. The address of the page is never believed on its own.
- A payment that the shop has not booked yet is checked again after 5, 25 and 85 seconds. A customer who leaves before that is not counted.
- An order counts once in each browser. The browser keeps the numeric order ids, at most 50, under `kb:counted-purchases` in its local storage. They are never sent.
- A payment for a custom order is not a purchase of the shop and is not counted.
- A customer who comes back from the bank in another browser, without a session, is not counted.

## 4. What is not sent

- No name, phone number, email, postal address, customer id, order id or order number.
- No query string: no search text, no filters, no sign-in codes. The price for this is that Umami cannot show UTM campaigns.
- No page title, because a title can hold an order number or a search.
- Ids, tokens and numbers inside a path: `/profile/orders/42/receipt` leaves as `/profile/orders/:id/receipt`. A product whose slug is only a number is shown as `/shop/:id` too.
- Of another site only its origin, such as `https://www.google.com`.
- Nothing from the home page preview of the panel.
- Nothing from a browser that asks not to be tracked (Do Not Track).

The cleaning runs in the browser before anything is sent: `apps/web/src/shared/lib/_analytics-payload.util.ts` and `_analytics-address.util.ts`. A new event or field must be added there, or it is dropped.

As with every web server, a request also shows the IP address and the browser name of the visitor to Umami, which uses them to estimate the place and the device. According to its documentation the tracker uses no cookies. Whether the shop needs a privacy text is a decision of the owner; the privacy page should name the statistics.

## 5. Backup and update

- **Backup:** everything is in the database of Umami. Turn on the scheduled backup of that database in Dokploy. The shop does not depend on it: losing it loses statistics only.
- **Keep `UMAMI_APP_SECRET`.** A new value signs everyone out and starts the counting of sessions again.
- **Growth:** Umami keeps its data until someone deletes it. Look at the size of the database from time to time.
- **Update:** make a backup, read the [release notes](https://github.com/umami-software/umami/releases), change the image tag of the `umami` service in `docker-compose.prod.yml`, and deploy. Umami updates its tables when it starts. To go back, restore the backup together with the old tag.

## 6. When something is wrong

| What you see                      | Look at                                                                                                                             |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| No visits at all                  | The page source must name `/script.js` of Umami. If not, the image was built without the two variables. Test without an ad blocker. |
| The Umami container restarts      | `UMAMI_DATABASE_URL` or `UMAMI_APP_SECRET` is empty or wrong. Read the container log.                                               |
| All visitors come from one place  | Umami sees the address of the proxy. Set `CLIENT_IP_HEADER` or `TRUSTED_PROXIES` as the Umami documentation says.                   |
| Fewer purchases than in the panel | Expected: blocked scripts and customers who close the page at the bank. The panel is right.                                         |

When Umami is down or blocked, the shop works as usual.
