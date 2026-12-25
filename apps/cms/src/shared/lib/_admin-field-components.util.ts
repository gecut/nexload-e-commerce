import type { CollectionConfig, DateField, Field, NumberField, TextField } from "payload";

import { match, P } from "ts-pattern";

import { TEHRAN_TIME_ZONE } from "@nexload-sdk/persian/date";

import { mapFields } from "./_map-fields.util";
import { serverOnlyField } from "./principal.access";

// These mean a whole day, so a time beside them would be noise.
const wholeDayFields = new Set(["endsAt", "startsAt", "transferredAt", "updatedOn"]);

type PickerAppearance = NonNullable<NonNullable<DateField["admin"]>["date"]>["pickerAppearance"];

const resolveAppearance = (appearance: PickerAppearance) => match(appearance)
  .with("dayAndTime", "dayOnly", "monthOnly", "timeOnly", (known) => known)
  .with(P.union("default", P.nullish), () => "dayOnly" as const)
  .exhaustive();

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
        /*
         * The SDK cell hands its formatted text to Payload's default cell, which reads the text of a date field as a
         * date and throws. As the cell of a text field it prints the text.
         */
        Cell: {
          clientProps: { display, field: { admin: {}, name: field.name, type: "text" } },
          path: "@nexload-sdk/payload-fields/admin/jalali-date-cell#JalaliDateCell",
        },
        Field: {
          clientProps: {
            appearance: resolveAppearance(field.admin?.date?.pickerAppearance),
            display,
            /*
             * Payload hands a custom field only the lock of the permissions, not `admin.readOnly`. The key is absent
             * for other dates, because `false` would override that lock.
             */
            ...(field.admin?.readOnly ? { readOnly: true } : {}),
            timeZone: TEHRAN_TIME_ZONE,
          },
          path: "@nexload-sdk/payload-fields/admin/jalali-date-field#JalaliDateFieldComponent",
        },
      },
      // Payload's date filter has a Gregorian calendar.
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

/** A component of the package, such as the one for a Sheba, gets only the lock of the permissions, as a date does. */
function handOnLock(field: TextField): TextField {
  const component = field.admin?.components?.Field;

  if (!field.admin?.readOnly || !component || typeof component === "string") {
    return field;
  }

  return {
    ...field,
    admin: {
      ...field.admin,
      components: {
        ...field.admin.components,
        Field: { ...component, clientProps: { ...component.clientProps, readOnly: true } },
      },
    },
  };
}

function attachComponents(field: Field): Field {
  if (field.type === "date") {
    return attachDateComponents(field);
  }
  if (field.type === "text") {
    return handOnLock(field);
  }

  return holdsBasisPoints(field) ? attachPercentComponent(field) : field;
}

const isStored = (field: Field) => (
  ("access" in field && field.access?.update === serverOnlyField)
  || (field.admin && "readOnly" in field.admin && field.admin.readOnly === true)
);

/*
 * Payload marks every field as read-only while a form loads or saves, so its own class cannot say which fields stay
 * that way. The theme draws no box around a field with this class.
 */
function markStored(field: Field): Field {
  if (!isStored(field)) {
    return field;
  }
  const ownClass = field.admin && "className" in field.admin ? field.admin.className : undefined;
  const className = [ownClass, "field-stored"].filter(Boolean).join(" ");

  return { ...field, admin: { ...field.admin, className } } as Field;
}

/**
 * Attaches the panel's field and cell components by field type, and by name for percents, and marks the fields that
 * nobody may change, at every depth.
 */
export function attachFieldComponents(fields: Field[]): Field[] {
  return mapFields(fields, (field) => markStored(attachComponents(field)));
}

function timestampField(name: "createdAt" | "updatedAt"): DateField {
  return {
    admin: { disableBulkEdit: true, hidden: true, readOnly: true },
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
