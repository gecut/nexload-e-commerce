import { sql } from "@payloadcms/db-postgres";

import type { ShopRule } from "./rule";

/** What was paid, booked and paid back, for orders and custom orders alike. */
export const paymentRules: readonly ShopRule[] = [
  {
    broken: sql`
      SELECT orders.id FROM orders LEFT JOIN payments AS payment ON payment.order_id = orders.id
      GROUP BY orders.id HAVING count(payment.id) <> 1 OR sum(payment.amount) <> orders.final_amount`,
    rule: "an order has one payment, of its total",
  },
  {
    broken: sql`
      SELECT custom.id FROM custom_orders AS custom
      LEFT JOIN payments AS deposit ON deposit.custom_order_id = custom.id AND deposit.purpose = 'deposit'
      LEFT JOIN payments AS balance ON balance.custom_order_id = custom.id AND balance.purpose = 'balance'
      WHERE deposit.amount IS DISTINCT FROM custom.deposit_amount
        OR (balance.id IS NOT NULL AND deposit.amount + balance.amount <> custom.order_total + custom.shipping_amount + custom.adjustment_total)
        OR (custom.status IN ('awaiting-balance', 'ready-to-ship', 'shipped', 'delivered')) <> (balance.id IS NOT NULL)
        OR (custom.status IN ('awaiting-deposit', 'expired')) <> (deposit.paid_at IS NULL)
        OR (custom.status IN ('ready-to-ship', 'shipped', 'delivered')) <> (balance.paid_at IS NOT NULL)`,
    rule: "the deposit and the balance of a custom order make its total, and are paid as far as its status says",
  },
  {
    broken: sql`
      SELECT payment.id FROM payments AS payment
      JOIN payment_invoices AS invoice ON invoice.id::text = payment.invoice_id::text
      WHERE invoice.amount_amount <> payment.amount
        OR (invoice.status = 'paid') <> (payment.paid_at IS NOT NULL)
        OR coalesce(invoice.paid_amount_amount, 0) <> payment.paid_amount
        OR (invoice.status = 'paid' AND payment.paid_amount <> payment.amount)
        OR (payment.paid_at IS NULL AND payment.paid_amount <> 0)`,
    rule: "a payment and its invoice agree",
  },
  {
    broken: sql`
      SELECT payment.id FROM payments AS payment
      LEFT JOIN orders ON orders.id = payment.order_id
      LEFT JOIN custom_orders AS custom ON custom.id = payment.custom_order_id
      JOIN payment_invoices AS invoice ON invoice.id::text = payment.invoice_id::text
      WHERE (invoice.status = 'open') <> (coalesce(orders.status::text = 'pending-payment', false)
        OR coalesce(custom.status::text = 'awaiting-deposit' AND payment.purpose = 'deposit', false)
        OR coalesce(custom.status::text = 'awaiting-balance' AND payment.purpose = 'balance', false))
      UNION ALL
      SELECT invoice.id FROM payment_invoices AS invoice
      LEFT JOIN payments AS payment ON payment.invoice_id::text = invoice.id::text WHERE payment.id IS NULL`,
    rule: "an invoice is open only while the shop waits for the money, and belongs to a payment",
  },
  {
    broken: sql`
      SELECT invoice.id FROM payment_invoices AS invoice
      LEFT JOIN payment_attempts AS attempt ON attempt.id = invoice.paid_attempt_id
      LEFT JOIN payment_verifications AS verified ON verified.attempt_id = attempt.id AND verified.outcome = 'succeeded'
      LEFT JOIN payment_events AS event ON event.invoice_id = invoice.id AND event.name = 'onInvoicePaid'
      WHERE invoice.status = 'paid'
      GROUP BY invoice.id, attempt.id
      HAVING attempt.id IS NULL OR attempt.invoice_id <> invoice.id OR attempt.status <> 'paid'
        OR attempt.payable_amount_amount <> invoice.paid_amount_amount
        OR count(DISTINCT verified.id) <> 1 OR min(verified.verified_amount_amount) <> invoice.paid_amount_amount
        OR count(DISTINCT event.id) <> 1`,
    rule: "a paid invoice has one paid attempt, one successful verification and one event",
  },
  {
    broken: sql`
      SELECT payment.id FROM payments AS payment
      LEFT JOIN payment_settlements AS booked ON booked.payment_id = payment.id AND booked.kind = 'paid'
      GROUP BY payment.id
      HAVING coalesce(sum(booked.amount), 0) <> payment.paid_amount OR count(booked.id) > 1
        OR min(abs(extract(epoch FROM booked.created_at - payment.paid_at))) > 60`,
    rule: "the money of a payment is booked once, when it came",
  },
  {
    broken: sql`
      SELECT payment.id FROM payments AS payment
      LEFT JOIN order_refunds AS refund ON refund.payment_id = payment.id AND refund.status = 'paid'
      GROUP BY payment.id
      HAVING coalesce(sum(refund.amount), 0) <> payment.refunded_amount OR payment.refunded_amount > payment.paid_amount`,
    rule: "what a payment gave back is the sum of its settled refunds",
  },
  {
    broken: sql`
      SELECT id FROM order_refunds
      WHERE (status = 'paid') <> (transferred_at IS NOT NULL) OR (status = 'paid') <> (provider_reference IS NOT NULL)`,
    rule: "a settled refund has the date and the number of its transfer",
  },
  {
    broken: sql`
      SELECT orders.id FROM orders
      JOIN payments AS payment ON payment.order_id = orders.id AND payment.paid_at IS NOT NULL
      LEFT JOIN order_refunds AS refund ON refund.payment_id = payment.id AND refund.cause = 'order-cancelled'
      WHERE orders.status = 'cancelled'
      GROUP BY orders.id, payment.id HAVING count(refund.id) <> 1 OR sum(refund.amount) <> payment.paid_amount`,
    rule: "a cancelled order that was paid has one refund, of the whole sum",
  },
  {
    broken: sql`
      SELECT payment.id FROM payments AS payment
      JOIN orders ON orders.id = payment.order_id
      JOIN payment_invoices AS invoice ON invoice.id::text = payment.invoice_id::text
      LEFT JOIN payment_attempts AS attempt ON attempt.invoice_id = invoice.id
      LEFT JOIN payment_verifications AS verified ON verified.attempt_id = attempt.id
      LEFT JOIN payment_events AS event ON event.invoice_id = invoice.id
      WHERE least(payment.created_at, invoice.created_at, attempt.created_at, verified.created_at, event.created_at) < orders.created_at
        OR greatest(attempt.created_at, verified.created_at, verified.received_at, event.created_at) > payment.paid_at + interval '1 minute'`,
    rule: "the rows of a payment were written between the order and the money",
  },
];
