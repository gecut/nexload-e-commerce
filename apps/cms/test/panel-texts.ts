import type { Block, CollectionConfig, Field, GlobalConfig, Option, Tab } from "payload";

import { isDeepStrictEqual } from "node:util";

import { getTranslation, type I18n } from "@payloadcms/translations";

export type PanelScreen = CollectionConfig | GlobalConfig;
type PlacedField = { field: Field; path: string };

/** One text of a place: which one it is, and what the config says there. */
type Part = [name: string, text: unknown];

/** A spot of a screen that holds texts: the screen itself, a field, a tab, a section or a block. */
type Place = {
  /**
   * Its name in keys and findings: `orders`, `orders.status`, or `orders.tab 2` for one without a name. The number
   * counts all tabs and sections without a name on the screen, from the top.
   */
  at: string;
  field?: Field;
  /** Without a name nothing but its texts tells it from another one. */
  isNameless?: boolean;
  /** The two cases in which a person misses nothing without the label. */
  mayLackLabel?: boolean;
  parts: Part[];
  path: string;
  /** Out of the form, the columns and the filters. */
  isUnseen?: boolean;
};

/** No person can open these three, and no other screen shows them. */
const unseenScreens = new Set(["auth-challenges", "outbox-events", "sms-dispatch-keys"]);

/** The screens that belong to the shop's panel, without Payload's own ones. */
export const panelScreens = (screens: readonly PanelScreen[]): PanelScreen[] => (
  screens.filter(({ slug }) => !slug.startsWith("payload-") && !unseenScreens.has(slug))
);

const isPersian = (text: unknown) => typeof text === "string" && /(?=\p{L})\p{Script=Arabic}/u.test(text);
const joinPath = (...names: (string | undefined)[]) => names.filter(Boolean).join(".");

// ---------------------------------------------------------------------------------------------------------------------
// The walk
// ---------------------------------------------------------------------------------------------------------------------

/** Out of the panel together with everything below it. */
const isCutOff = (field: Field) => (
  ("hidden" in field && field.hidden === true)
  || (field.admin !== undefined && "disabled" in field.admin && field.admin.disabled === true)
);

/**
 * `admin.hidden` alone hides a field in the form only: the column and filter panels still offer it. What stands below
 * such a field is judged for itself.
 */
function isOffForm(field: Field): boolean {
  const admin: { disableListColumn?: boolean; disableListFilter?: boolean; hidden?: boolean } = field.admin ?? {};

  return admin.hidden === true && admin.disableListColumn === true && admin.disableListFilter === true;
}

const isOffTheColumns = (field: Field) => field.type === "ui" && field.admin.disableListColumn === true;

const helpOf = (holder: object | undefined) => (holder && "description" in holder ? holder.description : undefined);
const optionPart = (option: Option): Part => (
  typeof option === "string" ? [`option ${option}`, option] : [`option ${option.value}`, option.label]
);

function fieldParts(field: Field): Part[] {
  const options = field.type === "select" || field.type === "radio" ? field.options : [];
  const rows = field.type === "array" || field.type === "blocks" ? field.labels : undefined;

  return [
    ["label", "label" in field ? field.label : undefined],
    ["help", helpOf(field.admin)],
    ...options.map(optionPart),
    ...(field.type === "array" || field.type === "blocks"
      ? [["row name", rows?.singular], ["plural row name", rows?.plural]] satisfies Part[]
      : []),
  ];
}

function screenParts(screen: PanelScreen): Part[] {
  return [
    ...("fields" in screen && "labels" in screen
      ? [["name", screen.labels?.singular], ["plural name", screen.labels?.plural]] satisfies Part[]
      : [["name", "label" in screen ? screen.label : undefined]] satisfies Part[]),
    ["page help", helpOf(screen.admin)],
  ];
}

/** Every place of a screen, also the unseen ones. Nothing is left out in silence: a rule decides what it skips. */
function placesOf(screen: PanelScreen): Place[] {
  let nameless = 0;
  const place = (path: string, rest: Omit<Place, "at" | "path">): Place => ({
    ...rest, at: joinPath(screen.slug, path), path,
  });
  const namelessPlace = (kind: "section" | "tab", isUnseen: boolean, parts: Part[]) => {
    nameless += 1;

    return place(`${kind} ${nameless}`, { isNameless: true, isUnseen, parts });
  };

  const tabPlaces = (tab: Tab, parentPath: string, isCut: boolean): Place[] => {
    const name = "name" in tab ? tab.name : undefined;
    const path = joinPath(parentPath, name);
    const parts: Part[] = [["label", tab.label], ["help", helpOf(tab) ?? helpOf(tab.admin)]];

    return [
      name ? place(path, { isUnseen: isCut, parts }) : namelessPlace("tab", isCut, parts),
      ...fieldPlaces(tab.fields, path, isCut, tab.fields.length === 1),
    ];
  };
  const blockPlaces = (block: Block | string, parentPath: string, isCut: boolean): Place[] => {
    const isName = typeof block === "string";
    const path = joinPath(parentPath, isName ? block : block.slug);

    return [
      // A block that stands elsewhere in the config has no text here, so it becomes a finding.
      place(path, { isUnseen: isCut, parts: [["label", isName ? undefined : block.labels?.singular]] }),
      ...(isName ? [] : fieldPlaces(block.fields, path, isCut)),
    ];
  };

  function fieldPlaces(fields: readonly Field[], parentPath: string, isAboveCut = false, standsAlone = false): Place[] {
    return fields.flatMap((field) => {
      const isCut = isAboveCut || isCutOff(field);
      const name = "name" in field ? field.name : undefined;
      const path = joinPath(parentPath, name);
      const parts = fieldParts(field);
      const isSection = field.type === "collapsible" || field.type === "group";
      const own = name
        ? [place(path, {
            field,
            isUnseen: isCut || name === "id" || isOffForm(field),
            mayLackLabel: isOffTheColumns(field)
              || (field.type === "group" && field.label === false && standsAlone),
            parts,
          })]
        : isSection ? [namelessPlace("section", isCut || field.admin?.hidden === true, parts)] : [];

      if (field.type === "tabs") return [...own, ...field.tabs.flatMap((tab) => tabPlaces(tab, path, isCut))];
      if (field.type === "blocks") {
        return [
          ...own,
          ...[...field.blocks, ...field.blockReferences ?? []].flatMap((block) => blockPlaces(block, path, isCut)),
        ];
      }

      return "fields" in field ? [...own, ...fieldPlaces(field.fields, path, isCut)] : own;
    });
  }

  return [{ at: screen.slug, parts: screenParts(screen), path: "" }, ...fieldPlaces(screen.fields, "")];
}

const seenPlaces = (screen: PanelScreen) => placesOf(screen).filter(({ isUnseen }) => !isUnseen);

/** Every field whose label a person can meet, in the form or in the column and filter panels of a list. */
export function visibleFields(screen: PanelScreen): PlacedField[] {
  return seenPlaces(screen).flatMap(({ field, path }) => (field && !isOffTheColumns(field) ? [{ field, path }] : []));
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules. Each one gives its findings, one line for each.
// ---------------------------------------------------------------------------------------------------------------------

const isHelp = (part: string) => part === "help" || part === "page help";

function missingParts({ at, mayLackLabel, parts }: Place, read: (text: unknown) => unknown): string[] {
  return parts
    .filter(([part, text]) => part !== "help" && !(part === "label" && mayLackLabel) && !isPersian(read(text)))
    .map(([part]) => `${at}: no Persian ${part}`);
}

/** The text as the panel prints it. */
const readWith = (i18n: I18n) => (text: unknown): unknown => (
  text === undefined || text === null || text === false
    ? undefined
    : getTranslation(text as Parameters<typeof getTranslation>[0], i18n)
);

/** 1. Every name, page help, label, option and row name that a person can meet is Persian. */
export function missingTexts(screens: readonly PanelScreen[], i18n: I18n): string[] {
  return screens.flatMap(seenPlaces).flatMap((place) => missingParts(place, readWith(i18n)));
}

/** All texts of the screens, help included, by the name of their place: `orders.status label`. */
export function panelTexts(screens: readonly PanelScreen[], i18n: I18n): Record<string, string> {
  const read = readWith(i18n);

  return Object.fromEntries(screens.flatMap(seenPlaces).flatMap(({ at, parts }) => (
    parts.flatMap(([part, text]) => {
      const words = read(text);

      return typeof words === "string" ? [[`${at} ${part}`, words]] : [];
    })
  )));
}

const oldAnywhere = [
  "تنوع", "بازپرداخت", "شماره همراه", "در حال پردازش", "تسویه", "دیدگاه", "پیام یا درخواست همکاری", "رسانه", "تعدیل",
  "نامک", "Slug", "نشانی صفحه", "کارمند", "مرجوعی", "رمز عبور", "تیراژ", "جایگاه چاپ", "محل چاپ", "پیوند", "URL", "API",
  "صدم درصد", "واحد پایه", "سرویس‌دهنده", "ارائه‌دهنده", "جدید", "تکرارناپذیری", "داشبورد", "فیلد", "آپلود",
  "لغو انتشار", "لطفا", "با موفقیت",
];

/**
 * Right words contain these: باقی‌مانده, مسئول, نویسنده. `\b` knows no Persian letter, and a joiner is part of a word.
 * A mark at the end of a word, as in «سندِ خرید», does not make another word of it.
 */
const oldWholeWords = ["مانده", "سئو", "سند"].map((word) => ({
  pattern: new RegExp(`(?<![\\p{L}\\p{M}\\p{N}\\u200c])${word}(?!\\p{M}*[\\p{L}\\p{N}\\u200c])`, "u"),
  word,
}));

/** The same word typed with the Arabic yeh and kaf, or in another case. */
const foldLetters = (text: string) => text.replaceAll("\u064a", "ی").replaceAll("\u0643", "ک").toLowerCase();

/** 2. No text says a word that the shop gave up. The key of a text is its place, as `panelTexts` gives it. */
export function oldWords(texts: Record<string, string>): string[] {
  return Object.entries(texts).flatMap(([key, written]) => {
    const text = foldLetters(written);

    return [
      ...oldAnywhere.filter((word) => text.includes(foldLetters(word))),
      ...oldWholeWords.filter(({ pattern }) => pattern.test(text)).map(({ word }) => word),
      // In an order «تصویر» meant the copy of a product or a customer. Everywhere else it is a picture.
      ...(key.endsWith("Snapshot label") && text.startsWith("تصویر") ? ["تصویر"] : []),
    ].map((word) => `${key}: «${word}»`);
  });
}

/**
 * 3. A help sentence belongs to one screen. A group of `allowed` names all places that may share one: a field by its
 * path, `products.slug`, the help of a page by its screen.
 */
export function repeatedHelp(screens: readonly PanelScreen[], allowed: readonly (readonly string[])[]): string[] {
  const helps = screens.flatMap((screen) => seenPlaces(screen).flatMap(({ at, parts }) => (
    parts.filter(([part, text]) => isHelp(part) && text !== undefined).map(([, text]) => ({ at, slug: screen.slug, text }))
  )));
  const unreadable = helps.filter(({ text }) => typeof text !== "string").map(({ at }) => `${at}: help is not a plain text`);
  const bySentence = Map.groupBy(helps.filter(({ text }) => typeof text === "string"), ({ text }) => text);

  return [
    ...unreadable,
    ...[...bySentence].flatMap(([text, places]) => {
      const isRepeated = new Set(places.map(({ slug }) => slug)).size > 1;
      const isAllowed = allowed.some((group) => places.every(({ at }) => group.includes(at)));

      return isRepeated && !isAllowed ? [`«${String(text)}»: ${places.map(({ at }) => at).join(", ")}`] : [];
    }),
  ];
}

function overwrittenParts(own: Place, shown: readonly Place[]): string[] {
  const texts = own.parts.filter(([, text]) => text !== undefined);
  const partOf = (place: Place, name: string) => place.parts.find(([part]) => part === name)?.[1];
  const isSame = (place: Place) => texts.every(([part, text]) => isDeepStrictEqual(partOf(place, part), text));

  if (own.isNameless) {
    return texts.length === 0 || shown.some((place) => place.isNameless && isSame(place)) ? [] : [`${own.at}: not in the panel`];
  }
  const same = shown.find(({ at, isNameless }) => at === own.at && !isNameless);

  if (!same) return [`${own.at}: not in the panel`];

  return texts
    .filter(([part, text]) => (
      !isDeepStrictEqual(partOf(same, part), text)
      && !(part === "label" && partOf(same, part) === false && same.mayLackLabel)
    ))
    .map(([part]) => `${own.at}: another ${part} in the panel`);
}

/** Calls `find` with each shop screen and the same screen of the panel. One that the panel does not have is a finding. */
const compareScreens = (
  raw: readonly PanelScreen[],
  built: readonly PanelScreen[],
  find: (own: PanelScreen, shown: PanelScreen) => string[],
) => panelScreens(raw).flatMap((own) => {
  const shown = built.find(({ slug }) => slug === own.slug);

  return shown ? find(own, shown) : [`${own.slug}: not in the panel`];
});

/** 4. A text stands in one place: neither the copy for the SDK nor a later layer says it again for a shop screen. */
export function doubledTexts(raw: readonly PanelScreen[], built: readonly PanelScreen[], sdkSlugs: string[]): string[] {
  return [
    ...raw.filter(({ slug }) => sdkSlugs.includes(slug)).map(({ slug }) => `${slug}: also in the texts of the SDK`),
    ...compareScreens(raw, built, (own, shown) => {
      const shownPlaces = placesOf(shown);

      return placesOf(own).flatMap((place) => overwrittenParts(place, shownPlaces));
    }),
  ];
}

/**
 * What a screen of the shop does not say itself. `raw` is the shop's own config, before any plugin puts words in;
 * `built` decides what a person can see. A field that only `built` has is Payload's.
 */
export function textsNotOwned(raw: readonly PanelScreen[], built: readonly PanelScreen[]): string[] {
  return compareScreens(raw, built, (own, shown) => {
    const seen = new Set(seenPlaces(shown).map(({ at }) => at));

    return placesOf(own)
      .filter(({ at, isNameless }) => isNameless || seen.has(at))
      .flatMap((place) => missingParts(place, (text) => text));
  });
}

/** Nested translations as Payload names them: `general:save`. */
export function flatTexts(texts: object, group = ""): Record<string, string> {
  return Object.fromEntries(Object.entries(texts).flatMap(([name, text]: [string, unknown]) => {
    const key = group ? `${group}:${name}` : name;

    return typeof text === "object" && text !== null ? Object.entries(flatTexts(text, key)) : [[key, String(text)]];
  }));
}

const namesIn = (text: string) => [...text.matchAll(/\{\{(.*?)\}\}/gu)].map(([, name = ""]) => name.trim());
const tagsIn = (text: string) => text.match(/<\/?\d+>/gu) ?? [];

/** 5. Payload prints the key for an empty text, and leaves a name or a tag that it does not know as it stands. */
export function brokenOverrides(overrides: Record<string, string>, known: Record<string, string>): string[] {
  return Object.entries(overrides).flatMap(([key, text]) => {
    const own = known[key];

    if (own === undefined) return [`${key}: unknown to Payload`];
    if (text.trim() === "") return [`${key}: empty`];
    if (text === own) return [`${key}: the same as Payload's`];

    return [
      ...namesIn(text).filter((name) => !namesIn(own).includes(name)).map((name) => `${key}: unknown {{${name}}}`),
      ...(isDeepStrictEqual(tagsIn(text), tagsIn(own)) ? [] : [`${key}: other tags`]),
    ];
  });
}
