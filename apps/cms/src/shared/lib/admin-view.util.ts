import type { CollectionConfig, Condition, Field } from "payload";

import { match, P } from "ts-pattern";

import { isAdmin, isStaff } from "./principal.access";

/** What a list of the panel shows. `hint` stands under its title; `tabs` are values of the field `status`. */
export type ListView = {
  columns: string[];
  hint?: string;
  search?: readonly string[];
  tabs?: string[];
};

/**
 * One place in the form of a page. A name is a field, two or more names are a row. A name inside a `group` is relative
 * to that group. `when` stands only on containers without a name: on a field, or on a group with a name, Payload would
 * make its database columns nullable.
 */
export type FormEntry =
  | string
  | string[]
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

/** Everything the panel shows of one collection. */
export type AdminView = { form?: FormEntry[]; list: ListView };

const listPagination = { defaultLimit: 25, limits: [25, 50, 100] };

/** Turns the list half of a view entry into Payload's list options. What the entry does not name stays. */
export function applyListView(collection: CollectionConfig, list: ListView): CollectionConfig {
  return {
    ...collection,
    admin: {
      ...collection.admin,
      ...(list.hint === undefined ? {} : { description: list.hint }),
      ...(list.search === undefined ? {} : { listSearchableFields: [...list.search] }),
      defaultColumns: list.columns,
      pagination: listPagination,
    },
  };
}

/** The fields that one part of an entry orders: a page, or a group with a name. */
type FormScope = {
  fields: Map<string, Field>;
  placed: Set<string>;
  /** The path of the group with a dot at its end, or nothing. */
  prefix: string;
  slug: string;
};

const refusal = ({ slug }: FormScope, reason: string) => new Error(`admin view "${slug}": ${reason}`);

const withAdmin = (field: Field, admin: object) => ({ ...field, admin: { ...field.admin, ...admin } }) as Field;

const isHidden = (field: Field) => Boolean(field.admin && "hidden" in field.admin && field.admin.hidden);

const isShown = (field: Field) => !(
  isHidden(field)
  || ("hidden" in field && field.hidden)
  || (field.admin && "disabled" in field.admin && field.admin.disabled)
);

/** Opens the containers without a name, so that every field stands under its own name. No entity has a named tab. */
function openContainers(fields: Field[]): Field[] {
  return fields.flatMap((field) => {
    if (field.type === "tabs") {
      return openContainers(field.tabs.flatMap((tab) => tab.fields));
    }

    return "fields" in field && !("name" in field) ? openContainers(field.fields) : [field];
  });
}

const placedTwice = (scope: FormScope, name: string) => refusal(scope, `field "${scope.prefix}${name}" is placed twice`);

function takeField(scope: FormScope, name: string): Field {
  const field = scope.fields.get(name);

  if (!field) {
    throw refusal(scope, `unknown field "${scope.prefix}${name}"`);
  }
  if (scope.placed.has(name)) {
    throw placedTwice(scope, name);
  }
  scope.placed.add(name);

  return field;
}

/** A field with a visible place. What was hidden before shows now. */
function takeVisible(scope: FormScope, name: string): Field {
  const field = takeField(scope, name);

  return isHidden(field) ? withAdmin(field, { hidden: false }) : field;
}

function placeField(scope: FormScope, name: string): Field {
  if (scope.fields.get(name)?.type === "join") {
    throw refusal(scope, `join "${scope.prefix}${name}" needs { join }`);
  }

  return takeVisible(scope, name);
}

function placeJoin(scope: FormScope, entry: Extract<FormEntry, { join: string }>): Field {
  const field = takeVisible(scope, entry.join);

  if (field.type !== "join") {
    throw refusal(scope, `field "${scope.prefix}${entry.join}" is no join`);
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
    throw refusal(scope, `field "${scope.prefix}${entry.group}" is no group`);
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

/** Services and jobs still validate the fields that support does not see. */
const isTechnicalReader: Condition = (_data, _siblingData, { user }) => !isStaff(user) || isAdmin(user);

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
      throw refusal(scope, "{ sidebar } stands only at the top level");
    })
    .with({ group: P.string }, (group) => [placeGroup(scope, group)])
    .with({ ui: P.string }, ({ component, ui }) => [placeUi(scope, ui, component)])
    .with({ join: P.string }, (join) => [placeJoin(scope, join)])
    .with({ technical: P.array() }, ({ technical }) => [{
      ...containerAdmin({ initCollapsed: true, when: isTechnicalReader }),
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
  const named = openContainers(fields).flatMap((field) => ("name" in field && field.name ? [[field.name, field] as const] : []));
  const scope: FormScope = { fields: new Map(named), placed: new Set(), prefix, slug };
  const arranged = prefix === "" ? placeAtTop(scope, form) : placeInside(scope, form);
  const rest = named.filter(([name]) => !scope.placed.has(name));
  const forgotten = rest.find(([, field]) => isShown(field));

  if (forgotten) {
    throw refusal(scope, `field "${prefix}${forgotten[0]}" is not placed`);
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
