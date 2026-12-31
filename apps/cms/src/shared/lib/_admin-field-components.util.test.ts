import type { CollectionConfig, DateField, Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { attachFieldComponents, withDateFilters, withExplicitTimestamps } from "./_admin-field-components.util";
import { serverOnlyField } from "./principal.access";

const FIELD_PATH = "@nexload-sdk/payload-fields/admin/jalali-date-field#JalaliDateFieldComponent";
const CELL_PATH = "@/admin/lists/date-cell.comp.client#DateCell";
const display = { dateStyle: "medium", digits: "persian", timeStyle: "short", timeZone: "Asia/Tehran" };
const dayDisplay = { dateStyle: "medium", digits: "persian", timeZone: "Asia/Tehran" };

type Appearance = NonNullable<NonNullable<DateField["admin"]>["date"]>["pickerAppearance"];

function attachDate(field: DateField): DateField {
  const [attached] = attachFieldComponents([field]);

  assert.equal(attached?.type, "date");

  return attached as DateField;
}

function appearanceOf(field: DateField): unknown {
  const component = attachDate(field).admin?.components?.Field as { clientProps: { appearance: unknown } };

  return component.clientProps.appearance;
}

test("a date gets the Jalali field and cell", () => {
  const { admin } = attachDate({
    name: "paidAt",
    type: "date",
    admin: { readOnly: true, date: { pickerAppearance: "dayAndTime" } },
  });

  assert.deepEqual(admin?.components, {
    Cell: { path: CELL_PATH, clientProps: { display } },
    Field: { path: FIELD_PATH, clientProps: { appearance: "dayAndTime", calendarYearsAhead: 1, display, timeZone: "Asia/Tehran" } },
  });
  assert.equal(admin.readOnly, true);
  assert.equal(admin.disableListFilter, true);
});

test("only a date at the top level of a list has a filter, and it is the Jalali one", () => {
  const paidAt: DateField = { name: "paidAt", type: "date" };
  const unseen: DateField = { name: "seenAt", type: "date", admin: { disableListColumn: true } };
  const [top, row, hidden] = withDateFilters(attachFieldComponents([paidAt, { fields: [paidAt], type: "row" }, unseen]));

  assert.ok(top?.type === "date" && row?.type === "row" && hidden?.type === "date");
  assert.equal(top.admin?.disableListFilter, false);
  assert.deepEqual(top.admin.components?.Filter, {
    clientProps: { appearance: "dayOnly", calendarYearsAhead: 1, display, name: "paidAt", timeZone: "Asia/Tehran" },
    path: "@nexload-sdk/payload-fields/admin/jalali-date-filter#JalaliDateFilter",
  });
  assert.equal((row.fields[0] as DateField | undefined)?.admin?.disableListFilter, true);
  assert.equal(hidden.admin?.disableListFilter, true);
});

test("a date without admin.readOnly has no readOnly key, so the permissions still lock it", () => {
  const component = attachDate({ name: "paidAt", type: "date" }).admin?.components?.Field as { clientProps: object };

  assert.equal("readOnly" in component.clientProps, false);
});

test("the calendar offers next year", () => {
  const yearsAheadOf = (admin: DateField["admin"]) => {
    const component = attachDate({ name: "startsAt", type: "date", admin }).admin?.components?.Field as {
      clientProps: { calendarYearsAhead?: number };
    };

    return component.clientProps.calendarYearsAhead;
  };

  assert.equal(yearsAheadOf(undefined), 1);
  for (const pickerAppearance of ["dayAndTime", "dayOnly", "monthOnly", "timeOnly"] as const) {
    assert.equal(yearsAheadOf({ date: { pickerAppearance }, readOnly: false }), 1);
  }
});

test("appearance: the four SDK values stay, anything else picks a day", () => {
  const dateWith = (pickerAppearance: Appearance): DateField => ({
    name: "paidAt", type: "date", admin: { date: { pickerAppearance } },
  });

  assert.equal(appearanceOf({ name: "paidAt", type: "date" }), "dayOnly");
  assert.equal(appearanceOf(dateWith("default")), "dayOnly");
  for (const appearance of ["dayAndTime", "dayOnly", "monthOnly", "timeOnly"] as const) {
    assert.equal(appearanceOf(dateWith(appearance)), appearance);
  }
});

test("an SDK component is replaced", () => {
  const { admin } = attachDate({
    name: "readAt",
    type: "date",
    admin: {
      components: {
        Cell: { path: CELL_PATH, clientProps: { display: dayDisplay } },
        Field: { path: FIELD_PATH, clientProps: { appearance: "dayOnly", display: dayDisplay, timeZone: "Asia/Tehran" } },
      },
      date: { pickerAppearance: "dayOnly" },
    },
  });

  assert.deepEqual(admin?.components, {
    Cell: { path: CELL_PATH, clientProps: { display } },
    Field: { path: FIELD_PATH, clientProps: { appearance: "dayOnly", calendarYearsAhead: 1, display, timeZone: "Asia/Tehran" } },
  });
});

test("a date that means a whole day shows no time", () => {
  for (const name of ["updatedOn", "transferredAt", "startsAt", "endsAt"]) {
    const { admin } = attachDate({ name, type: "date" });

    assert.deepEqual(admin?.components, {
      Cell: { path: CELL_PATH, clientProps: { display: dayDisplay } },
      Field: {
        path: FIELD_PATH,
        clientProps: { appearance: "dayOnly", calendarYearsAhead: 1, display: dayDisplay, timeZone: "Asia/Tehran" },
      },
    });
  }
});

test("other fields stay as they are and nested dates are attached", () => {
  const text: Field = { name: "title", type: "text", admin: { className: "x" } };
  const [attachedText, attachedGroup] = attachFieldComponents([
    text,
    { name: "credit", type: "group", fields: [{ name: "readAt", type: "date" }] },
  ]);

  assert.deepEqual(attachedText, { name: "title", type: "text", admin: { className: "x" } });
  assert.deepEqual(attachedGroup, {
    name: "credit",
    type: "group",
    fields: [attachDate({ name: "readAt", type: "date" })],
  });
});

test("a field that nobody may change gets the class field-stored after its own class", () => {
  assert.equal(classOf({ name: "title", type: "text", admin: { className: "x", readOnly: true } }), "x field-stored");
  assert.equal(classOf({ name: "title", type: "text", admin: { readOnly: true } }), "field-stored");
  assert.equal(classOf({ name: "title", type: "text", access: { update: serverOnlyField } }), "field-stored");
  assert.equal(classOf({ name: "paidAt", type: "date", admin: { readOnly: true } }), "field-stored");
});

test("a field that somebody may change stays without the class", () => {
  const fields: Field[] = [
    { name: "title", type: "text" },
    { name: "title", type: "text", admin: { className: "x", readOnly: false } },
    { name: "title", type: "text", access: { create: serverOnlyField, update: () => false } },
  ];

  assert.deepEqual(attachFieldComponents(fields), fields);
});

const cellOf = (field: Field) => (
  attachFieldComponents([field])[0]?.admin?.components as undefined | { Cell?: unknown }
)?.Cell;
const STATUS_CELL = "@/admin/lists/status-cell.comp.client#StatusCell";
const MOBILE_CELL = {
  clientProps: { kind: "mobile" },
  path: "@nexload-sdk/payload-fields/admin/formatted-cell#FormattedCell",
};

test("a list shows a status and every checkbox as a word", () => {
  assert.equal(cellOf({ name: "status", type: "select", options: ["paid"] }), STATUS_CELL);
  assert.equal(cellOf({ name: "outcome", type: "select", options: ["failed"] }), STATUS_CELL);
  assert.equal(cellOf({ name: "kind", type: "select", options: ["fixed"] }), undefined);
  for (const name of ["active", "isDefault", "published", "verifiedPurchase", "hasCredentials", "sensitive"]) {
    assert.equal(cellOf({ name, type: "checkbox" }), STATUS_CELL, name);
  }
});

test("a list shows people by name and mobile", () => {
  assert.equal(
    cellOf({ name: "customerSnapshot", type: "group", fields: [] }),
    "@/admin/lists/buyer-cell.comp.client#BuyerCell",
  );
  assert.equal(cellOf({ name: "shippingAddressSnapshot", type: "group", fields: [] }), undefined);
  assert.deepEqual(cellOf({ name: "phone", type: "text" }), MOBILE_CELL);
  assert.deepEqual(cellOf({ name: "recipientPhone", type: "text" }), MOBILE_CELL);
  assert.equal(cellOf({ name: "title", type: "text" }), undefined);
  assert.equal(
    cellOf({ name: "owner", type: "relationship", relationTo: "customers" }),
    "@/admin/lists/customer-cell.comp.client#CustomerCell",
  );
  assert.equal(cellOf({ name: "product", type: "relationship", relationTo: "products" }), undefined);
});

test("a list shows a logo whole", () => {
  assert.equal(
    cellOf({ name: "logo", type: "upload", relationTo: "media" }),
    "@/admin/lists/logo-cell.comp.client#LogoCell",
  );
  assert.equal(cellOf({ name: "image", type: "upload", relationTo: "media" }), undefined);
});

test("a list shows every other number with Persian digits", () => {
  assert.equal(cellOf({ name: "stockQuantity", type: "number" }), "@/admin/lists/number-cell.comp.client#NumberCell");
  assert.equal(cellOf({ name: "basisPoints", type: "number" }), undefined, "a percent is no column");
});

test("a list shows an amount with its unit", () => {
  const AMOUNT_CELL = "@/admin/lists/amount-cell.comp.client#AmountCell";
  const [group] = attachFieldComponents([
    { name: "payableAmount", type: "group", fields: [{ name: "amount", type: "number" }, { name: "unit", type: "select", options: ["IRR", "IRT"] }] },
  ]) as unknown as [{ fields: Field[] }];

  assert.equal(cellOf({ name: "amount", type: "number" }), AMOUNT_CELL);
  assert.equal(cellOf({ name: "adjustmentTotal", type: "number" }), AMOUNT_CELL);
  assert.equal((group.fields[0]?.admin?.components as { Cell?: unknown }).Cell, AMOUNT_CELL);
});

test("the key of an SMS gets the word of the message, in the list and in the form", () => {
  const [field] = attachFieldComponents([{ name: "template", type: "text", admin: { readOnly: true } }]);

  assert.deepEqual(field?.admin, {
    className: "field-stored",
    components: {
      Cell: "@/admin/lists/sms-template-cell.comp.client#SmsTemplateCell",
      Field: "@/admin/fields/sms-template-field.comp.client#SmsTemplateField",
    },
    disableListFilter: true,
    readOnly: true,
  });
});

test("a cell of its own stays, as the one of an amount", () => {
  const own = { path: "@nexload-sdk/payload-fields/admin/money-cell#MoneyCell" };

  assert.equal(cellOf({ name: "price", type: "number", admin: { components: { Cell: own } } }), own);
  assert.equal(cellOf({ name: "phone", type: "text", admin: { components: { Cell: own } } }), own);
});

test("a limit for free shipping keeps the currency of its cell, at the top and inside a group", () => {
  const clientProps = { currency: "IRT", display: { digits: "persian" } };
  const field: Field = {
    admin: { components: { Cell: { clientProps, path: "@nexload-sdk/payload-fields/admin/money-cell#MoneyCell" } } },
    name: "freeAbove",
    type: "number",
  };
  const [group] = attachFieldComponents([{ fields: [field], name: "shippingMethodSnapshot", type: "group" }]) as unknown as [{ fields: Field[] }];
  const marked = { clientProps, path: "@/admin/lists/money-cell.comp.client#MarkedMoneyCell" };

  assert.deepEqual(cellOf(field), marked);
  assert.deepEqual((group.fields[0]?.admin?.components as { Cell?: unknown }).Cell, marked);
});

const classOf = (field: Field) => (attachFieldComponents([field])[0]?.admin as undefined | { className?: string })?.className;

test("a relationship to an entry whose title is a code or a mobile is read from left to right", () => {
  const to = (relationTo: string, className?: string): Field => ({
    name: "target",
    type: "relationship",
    relationTo,
    ...(className === undefined ? {} : { admin: { className } }),
  } as Field);

  for (const slug of ["customers", "discounts", "order-returns", "orders", "product-variants", "sms-messages"]) {
    assert.equal(classOf(to(slug)), "ltr-field", slug);
  }
  for (const slug of ["articles", "categories", "products", "staff"]) {
    assert.equal(classOf(to(slug)), undefined, `the title of ${slug} is free text`);
  }
  assert.equal(classOf(to("customers", "x")), "x ltr-field");
});

test("a text that staff copy is read from left to right, and a mark of its own is not repeated", () => {
  for (const name of ["code", "email", "phone", "receptor", "refNumber", "sku", "trackingCode"]) {
    assert.equal(classOf({ name, type: "text" }), "ltr-field", name);
  }
  assert.equal(classOf({ name: "title", type: "text" }), undefined);
  assert.equal(
    classOf({ name: "trackingCode", type: "text", admin: { className: "ltr-field ltr-field--monospace" } }),
    "ltr-field ltr-field--monospace",
  );
});

test("a read-only field inside a tab gets the class field-stored", () => {
  const [tabs] = attachFieldComponents([{
    type: "tabs",
    tabs: [{ label: "اطلاعات اصلی", fields: [{ name: "title", type: "text", admin: { readOnly: true } }] }],
  }]);

  assert.deepEqual(tabs, {
    type: "tabs",
    tabs: [{
      label: "اطلاعات اصلی",
      fields: [{ name: "title", type: "text", admin: { className: "field-stored", readOnly: true } }],
    }],
  });
});

test("a number that holds basis points gets the percent field, and no column or filter", () => {
  const [discount, tax] = attachFieldComponents([
    { name: "basisPoints", type: "number", min: 1 },
    { name: "tax", type: "group", fields: [{ name: "rateBasisPoints", type: "number", admin: { readOnly: true } }] },
  ]);
  const admin = {
    components: { Field: "@/admin/fields/percent-field.comp.client#PercentField" },
    disableListColumn: true,
    disableListFilter: true,
  };

  assert.deepEqual(discount, { name: "basisPoints", type: "number", admin, min: 1 });
  assert.deepEqual(tax, {
    name: "tax",
    type: "group",
    fields: [{ name: "rateBasisPoints", type: "number", admin: { ...admin, className: "field-stored", readOnly: true } }],
  });
});

test("a text whose name ends like a percent stays as it is", () => {
  const text: Field = { name: "basisPoints", type: "text" };

  assert.deepEqual(attachFieldComponents([text]), [text]);
});

test("timestamps: a collection without them gets updatedAt, then createdAt, as its last two fields", () => {
  const { fields } = withExplicitTimestamps({ slug: "tags", fields: [{ name: "title", type: "text" }] });
  const translate = { t: (key: string) => key };

  assert.deepEqual(fields.map((field) => ("name" in field ? field.name : "")), ["title", "updatedAt", "createdAt"]);
  for (const field of fields.slice(1) as DateField[]) {
    const { label, name, ...options } = field;

    assert.deepEqual(options, {
      type: "date",
      admin: { hidden: true, readOnly: true },
      index: true,
    });
    assert.equal((label as (args: typeof translate) => string)(translate), `general:${name}`);
  }
});

test("timestamps: a collection that declares one or switches them off stays unchanged", () => {
  const collections: CollectionConfig[] = [
    { slug: "tags", fields: [{ name: "createdAt", type: "date" }] },
    { slug: "tags", fields: [{ name: "updatedAt", type: "date" }] },
    { slug: "tags", fields: [{ name: "title", type: "text" }], timestamps: false },
  ];

  for (const collection of collections) {
    assert.deepEqual(withExplicitTimestamps(collection), collection);
  }
});
