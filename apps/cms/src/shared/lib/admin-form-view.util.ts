import type { Condition, Field } from "payload";

import { match, P } from "ts-pattern";

import { isHidden, isShown, namedFields, refusal } from "./_form-fields.util";
import { isAdmin, isStaff } from "./principal.access";

/**
 * One place in the form of a page. A name is a field, two or more names are a row. A name inside a `group` is relative
 * to that group. `when` stands only on containers without a name: on a field, or on a group with a name, Payload would
 * make its database columns nullable.
 */
export type FormEntry =
  | string
  | [string, string, ...string[]]
  | {
      description?: string;
      fields: FormEntry[];
      /** Without it the section has no fold; with it the section folds, and this is its first state. */
      open?: boolean;
      section: string;
      when?: Condition;
    }
  | { tabs: { fields: FormEntry[]; label: string; when?: Condition }[] }
  /** Without a title, for two rows of which one shows. */
  | { row: FormEntry[]; when: Condition }
  | { sidebar: string[] }
  | { fields: FormEntry[]; group: string; label?: false }
  /** A component without data. */
  | { component: string; ui: string }
  /** The only way to place a join. */
  | { canAdd?: boolean; columns: string[]; join: string; sort?: string }
  /** A closed section that support does not see. */
  | { technical: FormEntry[] }
  /** Not in the form; the list may still show and filter it. */
  | { offForm: string[] }
  /** Nowhere in the panel. */
  | { removed: string[] };

/** The fields that one part of an entry orders: a page, or a group with a name. */
type FormScope = {
  fields: Map<string, Field>;
  placed: Set<string>;
  /** The path of the group with a dot at its end, or nothing. */
  prefix: string;
  slug: string;
};

const withAdmin = (field: Field, admin: object) => ({ ...field, admin: { ...field.admin, ...admin } }) as Field;

const placedTwice = (scope: FormScope, name: string) => refusal(scope.slug, `field "${scope.prefix}${name}" is placed twice`);

function takeField(scope: FormScope, name: string): Field {
  const field = scope.fields.get(name);

  if (!field) {
    throw refusal(scope.slug, `unknown field "${scope.prefix}${name}"`);
  }
  if (scope.placed.has(name)) {
    throw placedTwice(scope, name);
  }
  scope.placed.add(name);

  return field;
}

/** A field with a visible place. What was hidden in the form before shows now; what Payload never draws is refused. */
function takeVisible(scope: FormScope, name: string): Field {
  const field = takeField(scope, name);
  const visible = isHidden(field) ? withAdmin(field, { hidden: false }) : field;

  if (!isShown(visible)) {
    throw refusal(scope.slug, `field "${scope.prefix}${name}" cannot show`);
  }

  return visible;
}

function placeField(scope: FormScope, name: string): Field {
  if (scope.fields.get(name)?.type === "join") {
    throw refusal(scope.slug, `join "${scope.prefix}${name}" needs { join }`);
  }

  return takeVisible(scope, name);
}

function placeJoin(scope: FormScope, entry: Extract<FormEntry, { join: string }>): Field {
  const field = takeVisible(scope, entry.join);

  if (field.type !== "join") {
    throw refusal(scope.slug, `field "${scope.prefix}${entry.join}" is no join`);
  }

  return {
    ...field,
    ...(entry.sort === undefined ? {} : { defaultSort: entry.sort }),
    admin: { ...field.admin, allowCreate: entry.canAdd ?? false, defaultColumns: entry.columns },
  };
}

function placeGroup(scope: FormScope, entry: Extract<FormEntry, { group: string }>): Field {
  const field = takeVisible(scope, entry.group);

  if (field.type !== "group") {
    throw refusal(scope.slug, `field "${scope.prefix}${entry.group}" is no group`);
  }

  return {
    ...field,
    ...(entry.label === false ? { label: false } : {}),
    fields: arrange(field.fields, entry.fields, `${scope.prefix}${entry.group}.`, scope.slug),
  } as Field;
}

function placeUi(scope: FormScope, name: string, component: string): Field {
  // A field of the collection with this name counts as well, whether an entry has placed it or not.
  if (scope.fields.has(name) || scope.placed.has(name)) {
    throw placedTwice(scope, name);
  }
  scope.placed.add(name);

  return {
    admin: { components: { Field: component }, disableBulkEdit: true, disableListColumn: true },
    name,
    type: "ui",
  };
}

type ContainerOptions = { description?: string; initCollapsed?: boolean; when?: Condition };

function containerAdmin({ description, initCollapsed, when }: ContainerOptions) {
  const admin = {
    ...(description === undefined ? {} : { description }),
    ...(initCollapsed === undefined ? {} : { initCollapsed }),
    ...(when === undefined ? {} : { condition: when }),
  };

  return Object.keys(admin).length > 0 ? { admin } : {};
}

function placeSection(scope: FormScope, entry: Extract<FormEntry, { section: string }>): Field {
  const { description, open, section: label, when } = entry;
  const fields = placeInside(scope, entry.fields);

  return open === undefined
    ? { ...containerAdmin({ description, when }), fields, label, type: "group" }
    : { ...containerAdmin({ description, initCollapsed: !open, when }), fields, label, type: "collapsible" };
}

/** The `when` of what support does not see. Services and jobs still validate the fields in it. */
export const unlessSupport: Condition = (_data, _siblingData, { user }) => !isStaff(user) || isAdmin(user);

function placeEntry(scope: FormScope, entry: FormEntry): Field[] {
  return match(entry)
    .returnType<Field[]>()
    .with(P.string, (name) => [placeField(scope, name)])
    .with(P.array(P.string), (names) => [{ fields: names.map((name) => placeField(scope, name)), type: "row" }])
    .with({ section: P.string }, (section) => [placeSection(scope, section)])
    .with({ tabs: P.array() }, ({ tabs }) => [{
      tabs: tabs.map(({ fields, label, when }) => ({
        ...containerAdmin({ when }),
        fields: placeInside(scope, fields),
        label,
      })),
      type: "tabs",
    }])
    .with({ row: P.array() }, ({ row, when }) => [
      { ...containerAdmin({ when }), fields: placeInside(scope, row), type: "row" },
    ])
    .with({ sidebar: P.array() }, () => {
      throw refusal(scope.slug, "{ sidebar } stands only at the top level");
    })
    .with({ group: P.string }, (group) => [placeGroup(scope, group)])
    .with({ ui: P.string }, ({ component, ui }) => [placeUi(scope, ui, component)])
    .with({ join: P.string }, (join) => [placeJoin(scope, join)])
    .with({ technical: P.array() }, ({ technical }) => [{
      ...containerAdmin({ initCollapsed: true, when: unlessSupport }),
      fields: placeInside(scope, technical),
      label: "اطلاعات فنی",
      type: "collapsible",
    }])
    .with({ offForm: P.array() }, ({ offForm }) => (
      offForm.map((name) => withAdmin(takeField(scope, name), { hidden: true }))
    ))
    .with({ removed: P.array() }, ({ removed }) => removed.map((name) => withAdmin(takeField(scope, name), {
      disableBulkEdit: true,
      disabled: true,
      disableListColumn: true,
      disableListFilter: true,
      hidden: true,
    })))
    .exhaustive();
}

const placeInside = (scope: FormScope, form: FormEntry[]) => form.flatMap((entry) => placeEntry(scope, entry));

/** Payload reads the sidebar only from the fields at the top of the page. */
const placeAtTop = (scope: FormScope, form: FormEntry[]) => form.flatMap((entry) => (
  typeof entry === "object" && "sidebar" in entry
    ? entry.sidebar.map((name) => withAdmin(placeField(scope, name), { position: "sidebar" }))
    : placeEntry(scope, entry)
));

function arrange(fields: Field[], form: FormEntry[], prefix: string, slug: string): Field[] {
  const named = namedFields(slug, fields);
  const scope: FormScope = { fields: named, placed: new Set(), prefix, slug };
  const arranged = prefix === "" ? placeAtTop(scope, form) : placeInside(scope, form);
  const rest = [...named].filter(([name]) => !scope.placed.has(name));
  const forgotten = rest.find(([, field]) => isShown(field));

  if (forgotten) {
    throw refusal(slug, `field "${prefix}${forgotten[0]}" is not placed`);
  }

  return [...arranged, ...rest.map(([, field]) => field)];
}

/**
 * Turns the form half of a view entry into the fields of a page. It throws when the entry names an unknown field,
 * places one twice or leaves a visible one out, so a new field of an entity stops the start until somebody places it.
 */
export function applyFormView(fields: Field[], form: FormEntry[], slug: string): Field[] {
  return arrange(fields, form, "", slug);
}
