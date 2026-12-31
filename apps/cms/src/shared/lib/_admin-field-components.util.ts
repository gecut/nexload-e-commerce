import type { CollectionConfig, DateField, Field, NumberField, TextField } from "payload";

import { match, P } from "ts-pattern";

import { TEHRAN_TIME_ZONE } from "@nexload-sdk/persian/date";

import { isReadOnly } from "./_form-fields.util";
import { mapFields } from "./_map-fields.util";
import { serverOnlyField } from "./principal.access";

// These mean a whole day, so a time beside them would be noise.
const wholeDayFields = new Set(["endsAt", "startsAt", "transferredAt", "updatedOn"]);

type PickerAppearance = NonNullable<NonNullable<DateField["admin"]>["date"]>["pickerAppearance"];

const resolveAppearance = (appearance: PickerAppearance) => match(appearance)
  .with("dayAndTime", "dayOnly", "monthOnly", "timeOnly", (known) => known)
  .with(P.union("default", P.nullish), () => "dayOnly" as const)
  .exhaustive();

const DATE_FIELD = "@nexload-sdk/payload-fields/admin/jalali-date-field#JalaliDateFieldComponent";

function attachDateComponents(field: DateField): DateField {
  const display = {
    dateStyle: "medium",
    digits: "persian",
    ...(wholeDayFields.has(field.name) ? {} : { timeStyle: "short" }),
    timeZone: TEHRAN_TIME_ZONE,
  };

  return {
    ...field,
    admin: {
      ...field.admin,
      components: {
        ...field.admin?.components,
        Cell: {
          clientProps: { display },
          path: "@/admin/lists/date-cell.comp.client#DateCell",
        },
        Field: {
          clientProps: {
            appearance: resolveAppearance(field.admin?.date?.pickerAppearance),
            // The calendar ends with next year. A date that nobody may change is plain text and has none.
            calendarYearsAhead: 1,
            display,
            timeZone: TEHRAN_TIME_ZONE,
          },
          path: DATE_FIELD,
        },
      },
      // `withDateFilters` turns it on where the Jalali filter can stand.
      disableListFilter: true,
    },
  };
}

const holdsBasisPoints = (field: Field): field is NumberField => (
  field.type === "number" && field.name.endsWith("asisPoints")
);

function attachPercentComponent(field: NumberField): NumberField {
  return {
    ...field,
    admin: {
      ...field.admin,
      components: {
        ...field.admin?.components,
        Field: "@/admin/fields/percent-field.comp.client#PercentField",
      },
      // A list and its filter would speak of the stored number: 1500 for 15 percent.
      disableListColumn: true,
      disableListFilter: true,
    },
  } as NumberField;
}

/** Only the log of the SMS has a field with this name. It stores the key of the message, and staff read its word. */
function attachSmsTemplateComponent(field: TextField): TextField {
  return {
    ...field,
    admin: {
      ...field.admin,
      components: {
        ...field.admin?.components,
        Field: "@/admin/fields/sms-template-field.comp.client#SmsTemplateField",
      },
      // The filter would ask for the key, which stands nowhere in the panel.
      disableListFilter: true,
    },
  } as TextField;
}

const mobiles = new Set(["phone", "recipientPhone"]);
const listCell = (name: string) => `@/admin/lists/${name}`;

/** The cell of a list for this field, or nothing when the one of Payload is right. */
const readableCell = (field: Field) => match(field)
  .with({ name: P.union("outcome", "status"), type: "select" }, { type: "checkbox" }, () => listCell("status-cell.comp.client#StatusCell"))
  .with({ name: "customerSnapshot", type: "group" }, () => listCell("buyer-cell.comp.client#BuyerCell"))
  .with({ name: P.when((name) => mobiles.has(name)), type: "text" }, () => ({
    clientProps: { kind: "mobile" },
    path: "@nexload-sdk/payload-fields/admin/formatted-cell#FormattedCell",
  }))
  .with({ name: "template", type: "text" }, () => listCell("sms-template-cell.comp.client#SmsTemplateCell"))
  .with({ relationTo: "customers", type: "relationship" }, () => listCell("customer-cell.comp.client#CustomerCell"))
  .with({ name: "logo", type: "upload" }, () => listCell("logo-cell.comp.client#LogoCell"))
  .with({ name: P.union("adjustmentTotal", "amount"), type: "number" }, () => listCell("amount-cell.comp.client#AmountCell"))
  .with({ type: "number" }, () => listCell("number-cell.comp.client#NumberCell"))
  // Fields are open: every other type and name keeps the cell of Payload.
  .otherwise(() => undefined);

function attachCell(field: Field): Field {
  const Cell = readableCell(field);
  const own = field.admin?.components;

  return Cell === undefined || (own && "Cell" in own && own.Cell)
    ? field
    : { ...field, admin: { ...field.admin, components: { ...own, Cell } } } as Field;
}

/**
 * The only amount that a card of a phone puts a word before and that can be empty. The currency stays with the cell,
 * because the copy inside an order stores no unit beside the amount.
 */
function markEmptyAmount(field: NumberField): NumberField {
  const own = field.admin?.components?.Cell;

  return typeof own === "object"
    ? {
        ...field,
        admin: {
          ...field.admin,
          components: { ...field.admin?.components, Cell: { ...own, path: listCell("money-cell.comp.client#MarkedMoneyCell") } },
        },
      }
    : field;
}

function attachComponents(field: Field): Field {
  if (field.type === "date") {
    return attachDateComponents(field);
  }
  if (field.type === "number" && field.name === "freeAbove") {
    return markEmptyAmount(field);
  }
  if (holdsBasisPoints(field)) {
    return attachPercentComponent(field);
  }

  if (field.type === "text" && field.name === "template") {
    return attachCell(attachSmsTemplateComponent(field));
  }

  return attachCell(field);
}

const isStored = (field: Field) => (
  ("access" in field && field.access?.update === serverOnlyField)
  || isReadOnly(field)
);

const withClass = (field: Field, name: string): Field => {
  const own = field.admin && "className" in field.admin ? field.admin.className : undefined;

  return own?.split(" ").includes(name)
    ? field
    : { ...field, admin: { ...field.admin, className: [own, name].filter(Boolean).join(" ") } } as Field;
};

/*
 * The one rule for directions: free text, such as a name or a title, has the direction of the page; what staff copy is
 * read from left to right. The theme does that for the class `ltr-field`, in a box and in a list. Most entities set it
 * themselves; these are the texts that do not, and the collections whose title is such a text. The theme names the same
 * collections for the title of their pages.
 */
const copiedTexts = new Set(["code", "email", "phone", "receptor", "refNumber", "sku", "trackingCode"]);
const codeTitledCollections = new Set<string>([
  "customers",
  "discounts",
  "media",
  "order-returns",
  "orders",
  "product-variants",
  "sms-messages",
]);

const isCopied = (field: Field) => (
  (field.type === "text" && copiedTexts.has(field.name))
  || (field.type === "relationship" && typeof field.relationTo === "string" && codeTitledCollections.has(field.relationTo))
);

const markCopied = (field: Field): Field => (isCopied(field) ? withClass(field, "ltr-field") : field);

/*
 * Payload marks every field as read-only while a form loads or saves, so its own class cannot say which fields stay
 * that way. The theme draws no box around a field with this class.
 */
const markStored = (field: Field): Field => (isStored(field) ? withClass(field, "field-stored") : field);

/**
 * Attaches the panel's field and cell components by field type, and by name for percents, and marks what is read from
 * left to right and what nobody may change, at every depth.
 */
export function attachFieldComponents(fields: Field[]): Field[] {
  return mapFields(fields, (field) => markStored(markCopied(attachComponents(field))));
}

function withDateFilter(field: DateField): DateField {
  const { admin } = field;
  const input = admin?.components?.Field;

  if (typeof input !== "object" || input.path !== DATE_FIELD || admin?.disableListColumn) return field;

  return {
    ...field,
    admin: {
      ...admin,
      components: {
        ...admin?.components,
        Filter: {
          clientProps: { ...input.clientProps, name: field.name },
          path: "@nexload-sdk/payload-fields/admin/jalali-date-filter#JalaliDateFilter",
        },
      },
      disableListFilter: false,
    },
  };
}

/**
 * Gives the dates of a list their Jalali filter. It runs after the form is arranged: Payload asks for the filter of a
 * field only at the top level, and would show its Gregorian one for a date inside a row or a section.
 */
export const withDateFilters = (fields: Field[]): Field[] => (
  fields.map((field) => (field.type === "date" ? withDateFilter(field) : field))
);

function timestampField(name: "createdAt" | "updatedAt"): DateField {
  return {
    admin: { hidden: true, readOnly: true },
    index: true,
    label: ({ t }) => t(`general:${name}`),
    name,
    type: "date",
  };
}

/**
 * Declares the timestamps that Payload would add after the plugins, so that they get the same components as every
 * other date. The order and the index are Payload's own: a change would be a migration.
 */
export function withExplicitTimestamps(collection: CollectionConfig): CollectionConfig {
  const declaresTimestamp = collection.fields.some((field) => (
    "name" in field && (field.name === "createdAt" || field.name === "updatedAt")
  ));

  if (collection.timestamps === false || declaresTimestamp) {
    return collection;
  }

  return { ...collection, fields: [...collection.fields, timestampField("updatedAt"), timestampField("createdAt")] };
}
