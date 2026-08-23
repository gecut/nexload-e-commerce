import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = new URL(
  "../../migrations/20260823_090000_notifications.ts",
  import.meta.url,
);

test("notification migration creates private, replay-safe delivery storage", async () => {
  const source = await readFile(migration, "utf8");

  assert.match(source, /CREATE TABLE "notifications"/);
  assert.match(source, /CREATE TABLE "notification_deliveries"/);
  assert.match(source, /notifications_event_key_idx/);
  assert.match(source, /notification_deliveries_idempotency_key_idx/);
  for (const index of [
    "notification_deliveries_channel_idx",
    "notification_deliveries_recipient_idx",
    "notification_deliveries_provider_idx",
    "notification_deliveries_claimed_at_idx",
    "notification_deliveries_provider_reference_idx",
    "notification_deliveries_sent_at_idx",
    "notification_deliveries_failed_at_idx",
  ]) assert.match(source, new RegExp(index));
  assert.match(source, /notification_deliveries_claimable_idx/);
  assert.match(source, /notification_deliveries_attempts_check/);
  assert.match(source, /notification_deliveries_recipient_e164_check/);
  assert.match(source, /ON DELETE restrict/);
  assert.match(source, /payload_locked_documents_rels_notifications_fk/);
  assert.match(source, /payload_locked_documents_rels_notification_deliveries_fk/);
});

test("notification migration refuses destructive rollback", async () => {
  const source = await readFile(migration, "utf8");
  const down = source.slice(source.indexOf("export async function down"));

  assert.doesNotMatch(down, /DROP TABLE/);
  assert.match(down, /no destructive down migration/i);
});
