import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { defineEntity } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  canonicalMoney,
  canonicalSlug,
  iranianMobileField,
  normalizeIranianMobile,
  normalizePostalCode,
  postalCodeField
} from "./semantic-fields";

describe(
  "semantic fields", () => {
    it(
      "preserves Nexload slug hooks and Admin components", () => {
        const { slug, slugLock, } = canonicalSlug({ source: "title", });
        const entity = defineEntity({
          name: "SemanticFieldSmoke",
          fields: { slug, slugLock, },
        });
        const compiledSlug = entity.payload
          .all()
          .find((candidate) => "name" in candidate && candidate.name === "slug");
        const compiledLock = entity.payload
          .all()
          .find((candidate) => "name" in candidate && candidate.name === "slugLock");

        assert.ok(compiledSlug && "hooks" in compiledSlug);
        assert.ok(compiledLock && "admin" in compiledLock);
        assert.equal(
          compiledSlug.type, "text"
        );
        assert.equal(
          compiledLock.type, "checkbox"
        );
        assert.ok(compiledSlug.hooks?.beforeValidate?.length);
        assert.ok(compiledSlug.admin?.components?.Field);
        assert.equal(
          compiledLock.defaultValue, true
        );
        assert.equal(
          slug.schema.safeParse("persian-product").success, true
        );
        assert.equal(
          slugLock.schema.safeParse(false).success, true
        );
      }
    );

    it(
      "uses safe integer Toman units", () => {
        const price = canonicalMoney("price");
        const compiledPrice = defineEntity({
          name: "MoneySmoke",
          fields: { price, },
        })
          .payload.all()
          .find((candidate) => "name" in candidate && candidate.name === "price");

        assert.ok(compiledPrice && "admin" in compiledPrice);
        assert.equal(
          compiledPrice.type, "number"
        );
        assert.ok(compiledPrice.admin?.components?.Field);
        assert.equal(
          compiledPrice.custom?.nexload?.money?.code, "IRT"
        );
        assert.equal(
          price.schema.safeParse(125_000).success, true
        );
        assert.equal(
          price.schema.safeParse(12.5).success, false
        );
        assert.equal(
          price.schema.safeParse(-1).success, false
        );
      }
    );

    it(
      "persists Jalali-presented dates as ISO strings", () => {
        const startsAt = canonicalJalaliDate("startsAt");
        const compiledDate = defineEntity({
          name: "DateSmoke",
          fields: { startsAt, },
        })
          .payload.all()
          .find((candidate) => "name" in candidate && candidate.name === "startsAt");

        assert.ok(compiledDate && "admin" in compiledDate);
        assert.equal(
          compiledDate.type, "date"
        );
        assert.ok(compiledDate.admin?.components?.Field);
        assert.equal(
          startsAt.schema.safeParse("2026-07-26T10:00:00.000Z").success, true
        );
        assert.equal(
          startsAt.schema.safeParse("1405/05/04").success, false
        );
      }
    );

    it(
      "normalizes Iranian mobile numbers to E.164", () => {
        for (const input of [
          "0912 000 0000",
          "۰۹۱۲۰۰۰۰۰۰۰",
          "٠٩١٢٠٠٠٠٠٠٠",
          "989120000000",
          "00989120000000",
          "+989120000000"
        ]) {
          assert.equal(
            normalizeIranianMobile(input), "+989120000000"
          );
        }
        assert.throws(() => normalizeIranianMobile("02188776655"));
        assert.equal(
          iranianMobileField().schema.safeParse("09120000000").data, "+989120000000"
        );
      }
    );

    it(
      "normalizes Iranian postal codes and rejects repeated digits", () => {
        assert.equal(
          normalizePostalCode("۱۲۳۴۵-۶۷۸۹۰"), "1234567890"
        );
        assert.throws(() => normalizePostalCode("1111111111"));
        assert.equal(
          postalCodeField().schema.safeParse("1234567890").success, true
        );
      }
    );

    it(
      "supports nullable Jalali and money contracts", () => {
        const nullableDate = canonicalJalaliDate(
          "paidAt", { nullable: true, }
        );
        const nullableMoney = canonicalMoney(
          "compareAtPrice", { nullable: true, }
        );
        assert.equal(
          nullableDate.schema.safeParse(null).success, true
        );
        assert.equal(
          nullableMoney.schema.safeParse(null).success, true
        );
      }
    );
  }
);
