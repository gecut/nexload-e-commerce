import { sql } from "@payloadcms/db-postgres";

import type { ShopRule } from "./rule";

const paidStatuses = sql`('paid', 'processing', 'shipped', 'delivered')`;

/** The totals, dates and events of the orders. */
export const orderRules: readonly ShopRule[] = [
  {
    broken: sql`SELECT id FROM order_items WHERE line_total <> unit_price * quantity OR unit_price <> pricing_snapshot_effective_unit_price`,
    rule: "a line costs its unit price times its quantity",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders LEFT JOIN order_items AS item ON item.order_id = orders.id
      GROUP BY orders.id HAVING orders.subtotal <> coalesce(sum(item.line_total), 0)`,
    rule: "the subtotal is the sum of the lines",
  },
  {
    broken: sql`
      SELECT id FROM orders
      WHERE final_amount <> subtotal - discount_amount + shipping_amount
          + CASE WHEN tax_snapshot_prices_include_tax IS FALSE THEN tax_amount ELSE 0 END
        OR shipping_amount <> CASE WHEN shipping_method_snapshot_payment_mode = 'pay-on-delivery' THEN 0 ELSE shipping_method_snapshot_price END`,
    rule: "the total is the subtotal without the discount, with shipping and tax",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders LEFT JOIN discount_redemptions AS used ON used.order_id = orders.id
      WHERE orders.status NOT IN ('cancelled', 'expired')
      GROUP BY orders.id
      HAVING orders.discount_amount <> coalesce(sum(used.amount), 0)
        OR (orders.discount_amount > 0) <> (orders.discount_snapshot IS NOT NULL)
        OR orders.discount_amount <> coalesce((orders.discount_snapshot ->> 'amount')::numeric, 0)`,
    rule: "a discount is in the order, in its snapshot and in the uses of the code with one amount",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders
      WHERE (stock_released_at IS NOT NULL) <> (status IN ('cancelled', 'expired'))
        OR (cancelled_at IS NOT NULL) <> (status = 'cancelled')
        OR (shipped_at IS NOT NULL) <> (status IN ('shipped', 'delivered'))
        OR (delivered_at IS NOT NULL) <> (status = 'delivered')`,
    rule: "an order has the dates of its status and no others",
  },
  {
    broken: sql`
      SELECT id FROM orders
      WHERE status IN ('shipped', 'delivered') AND tracking_code IS NULL
        AND shipping_method_snapshot_provider IN ('post', 'tipax')`,
    rule: "a parcel of the post or Tipax has a tracking code",
  },
  {
    broken: sql`
      SELECT id FROM (
        SELECT order_id AS id, created_at, lag(created_at) OVER (PARTITION BY order_id ORDER BY id) AS before,
          type::text AS type, row_number() OVER (PARTITION BY order_id ORDER BY id) AS place
        FROM order_events
      ) AS event
      WHERE created_at < before OR (place = 1) <> (type = 'placed')`,
    rule: "the events of an order start with the placement and follow each other in time",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders
      LEFT JOIN LATERAL (
        SELECT type::text AS type, created_at FROM order_events
        WHERE order_id = orders.id AND type::text IN ('placed', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'expired')
        ORDER BY id DESC LIMIT 1
      ) AS last ON true
      WHERE last.type IS DISTINCT FROM CASE orders.status::text WHEN 'pending-payment' THEN 'placed' ELSE orders.status::text END`,
    rule: "the last step in the events is the status of the order",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders
      JOIN order_events AS event ON event.order_id = orders.id
      WHERE (event.type = 'shipped' AND abs(extract(epoch FROM event.created_at - orders.shipped_at)) > 60)
        OR (event.type = 'delivered' AND abs(extract(epoch FROM event.created_at - orders.delivered_at)) > 60)
        OR (event.type = 'cancelled' AND abs(extract(epoch FROM event.created_at - orders.cancelled_at)) > 60)
        OR (event.type IN ('cancelled', 'expired') AND abs(extract(epoch FROM event.created_at - orders.stock_released_at)) > 60)`,
    rule: "the dates of an order are those of its events",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders
      JOIN payments AS payment ON payment.order_id = orders.id
      LEFT JOIN order_events AS event ON event.order_id = orders.id AND event.type = 'paid'
      GROUP BY orders.id, payment.id
      HAVING count(event.id) <> CASE WHEN payment.paid_at IS NULL THEN 0 ELSE 1 END
        OR (orders.status IN ${paidStatuses} AND payment.paid_at IS NULL)
        OR (orders.status IN ('pending-payment', 'expired') AND payment.paid_at IS NOT NULL)`,
    rule: "every paid order has one paid event, and no other order has one",
  },
  {
    broken: sql`
      SELECT id FROM orders
      WHERE regexp_replace(number, '^.*-', '')::bigint > (SELECT last_value FROM commerce_order_number_seq)
      UNION ALL
      SELECT id FROM custom_orders
      WHERE regexp_replace(number, '^.*-', '')::bigint > (SELECT last_value FROM commerce_custom_order_number_seq)`,
    rule: "the next order number is a new one",
  },
  {
    broken: sql`
      SELECT id FROM (SELECT id, created_at, lag(created_at) OVER (ORDER BY number) AS before FROM orders) AS numbered
      WHERE created_at < before`,
    rule: "the order numbers rise with the dates",
  },
  {
    broken: sql`
      SELECT request.id FROM order_returns AS request
      JOIN orders ON orders.id = request.order_id
      JOIN order_items AS item ON item.id = request.order_item_id
      LEFT JOIN order_refunds AS refund ON refund.id = request.refund_id
      LEFT JOIN payments AS payment ON payment.id = refund.payment_id
      WHERE item.order_id <> orders.id OR request.customer_id <> orders.customer_id OR request.quantity > item.quantity
        OR orders.status <> 'delivered' OR request.created_at < orders.delivered_at
        OR (request.status = 'pending') <> (request.decided_at IS NULL)
        OR (request.status = 'pending') <> (request.staff_reply IS NULL)
        OR (request.status = 'closed') <> (request.closed_at IS NOT NULL)
        OR (request.status = 'closed') <> (request.outcome IS NOT NULL)
        OR request.decided_at < request.created_at OR request.closed_at < request.decided_at
        OR (refund.id IS NOT NULL AND (payment.order_id <> orders.id OR refund.amount > item.unit_price * request.quantity))`,
    rule: "a return belongs to a delivered line, and has the answers and dates of its status",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders
      JOIN discounts AS code ON code.code = orders.discount_snapshot ->> 'code'
      JOIN LATERAL (
        SELECT coalesce(sum(item.line_total), 0) AS eligible FROM order_items AS item
        WHERE item.order_id = orders.id AND CASE code.scope::text
          WHEN 'all' THEN true
          WHEN 'products' THEN EXISTS (
            SELECT 1 FROM discount_products AS target WHERE target.discount_id = code.id AND target.product_id = item.product_id)
          ELSE EXISTS (
            SELECT 1 FROM discount_categories AS target
            JOIN product_categories AS link ON link.category_id = target.category_id
            WHERE target.discount_id = code.id AND link.product_id = item.product_id) END
      ) AS lines ON true
      WHERE orders.discount_amount <> least(lines.eligible, CASE code.kind::text
          WHEN 'fixed' THEN code.fixed_amount
          ELSE least(floor(lines.eligible * code.basis_points / 10000), code.max_discount) END)
        OR lines.eligible < code.min_subtotal
        OR orders.created_at NOT BETWEEN code.starts_at AND code.ends_at`,
    rule: "a discount is what its code gives on the day of the order",
  },
];
