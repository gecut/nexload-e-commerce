import type { CollectionConfig, Field, GlobalConfig } from "payload";

import { mapFields } from "@/shared/lib/_map-fields.util";

export type PanelScreen = CollectionConfig | GlobalConfig;
type PlacedField = { field: Field; path: string };

/** No person can open these three, and no other screen shows them. */
const unseenScreens = new Set(["auth-challenges", "outbox-events", "sms-dispatch-keys"]);

const isPersian = (text: unknown) => typeof text === "string" && /[\u0600-\u06ff]/u.test(text);
const joinPath = (parent: string, name: string | undefined) => [parent, name].filter(Boolean).join(".");

/** Out of the panel together with everything below it. */
const isCutOff = (field: Field) => (
  ("hidden" in field && field.hidden === true)
  || (field.admin !== undefined && "disabled" in field.admin && field.admin.disabled === true)
);

/**
 * `admin.hidden` alone hides a field in the form only: the column and filter panels still offer it. What stands below
 * such a field is judged for itself.
 */
function isUnseen(field: Field): boolean {
  const admin: { disableListColumn?: boolean; disableListFilter?: boolean; hidden?: boolean } = field.admin ?? {};

  return field.type === "ui"
    ? admin.disableListColumn === true
    : admin.hidden === true && admin.disableListColumn === true && admin.disableListFilter === true;
}

function placeFields(fields: readonly Field[], parentPath: string): PlacedField[] {
  return fields.flatMap((field) => {
    if (isCutOff(field)) return [];

    const name = "name" in field ? field.name : undefined;
    const path = joinPath(parentPath, name);
    const own = name === undefined || name === "id" || isUnseen(field) ? [] : [{ field, path }];

    if (field.type === "tabs") {
      return [
        ...own,
        ...field.tabs.flatMap((tab) => placeFields(tab.fields, joinPath(path, "name" in tab ? tab.name : undefined))),
      ];
    }

    return "fields" in field ? [...own, ...placeFields(field.fields, path)] : own;
  });
}

/** Every field whose label a person can meet, in the form or in the column and filter panels of a list. */
export function visibleFields(screen: PanelScreen): PlacedField[] {
  return placeFields(screen.fields, "");
}

function fieldsByPath(screen: PanelScreen): Map<string, Field> {
  const fields = new Map<string, Field>();

  mapFields(screen.fields, (field, path) => {
    if ("name" in field) fields.set(path, field);

    return field;
  });

  return fields;
}

function fieldFindings(field: Field): string[] {
  const options = field.type === "select" || field.type === "radio" ? field.options : [];
  const rows = field.type === "array" ? field.labels : undefined;

  return [
    ...("label" in field && isPersian(field.label) ? [] : ["label"]),
    ...options.flatMap((option) => (
      typeof option === "string" ? [`option ${option}`] : isPersian(option.label) ? [] : [`option ${option.value}`]
    )),
    ...(field.type !== "array" || (isPersian(rows?.singular) && isPersian(rows?.plural)) ? [] : ["row name"]),
  ];
}

function screenFindings(screen: PanelScreen): string[] {
  const names = "labels" in screen
    ? [screen.labels?.singular, screen.labels?.plural]
    : ["label" in screen ? screen.label : undefined];

  return [
    ...(names.every(isPersian) ? [] : ["name"]),
    ...(isPersian(screen.admin?.description) ? [] : ["page help"]),
  ];
}

/**
 * What a screen of the shop does not say itself, one line for each text. `raw` is the shop's own config, before any
 * plugin puts words in; `built` decides what a person can see.
 */
export function textsNotOwned(raw: readonly PanelScreen[], built: readonly PanelScreen[]): string[] {
  return raw.filter(({ slug }) => !unseenScreens.has(slug)).flatMap((screen) => {
    const shown = built.find(({ slug }) => slug === screen.slug);
    const own = fieldsByPath(screen);

    return [
      ...screenFindings(screen).map((part) => `${screen.slug}: ${part}`),
      ...(shown ? visibleFields(shown) : []).flatMap(({ path }) => {
        const field = own.get(path);

        return field ? fieldFindings(field).map((part) => `${screen.slug}.${path}: ${part}`) : [];
      }),
    ];
  });
}
