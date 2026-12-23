import type { CollectionConfig, DateField, Field } from "payload";

import { match, P } from "ts-pattern";

import { TEHRAN_TIME_ZONE } from "@nexload-sdk/persian/date";

import { mapFields } from "./_map-fields.util";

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

/** Attaches the panel's field and cell components by field type, at every depth. */
export function attachFieldComponents(fields: Field[]): Field[] {
  return mapFields(fields, (field) => (field.type === "date" ? attachDateComponents(field) : field));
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
