# Config patterns

Shapes that carried a panel of about 40 screens. Names are examples; the responsibilities are the point.

## 1. One presentation plugin

One Payload plugin changes how collections and globals look. Collection files stay about data, access and hooks.

Its place in the order matters. It runs after every plugin that adds collections, so that those get the same treatment, and before plugins that add technical fields or audit hooks. Inside, keep this order:

1. Texts for the collections of third-party packages.
2. Validation messages that name the field.
3. Explicit `createdAt` and `updatedAt`, so that they can have a label, a cell and a place.
4. Cells and inputs by field type.
5. Form view, then list view.
6. Menu group, hidden API tab, shared slots.
7. Collections sorted by menu group.
8. Translations, merged group by group.

Check: run the migration check after step 7 changes, because the order of the collections names colliding indexes.

## 2. View entries

One entry for each screen holds the order of the form and the columns of the list.

```ts
type FormEntry =
  | string // a field
  | [string, string] // two short fields in one row
  | { section: string; fields: FormEntry[]; open?: boolean; when?: Condition }
  | { tabs: { label: string; fields: FormEntry[]; when?: Condition }[] }
  | { sidebar: string[] }
  | { group: string; fields: FormEntry[] } // inside a named group
  | { join: string; columns: string[] }
  | { ui: string; component: string }
  | { technical: FormEntry[] } // closed, only for admins
  | { offForm: string[] } // sent and stored, shown elsewhere
  | { removed: string[] }; // stored, but nowhere in the panel

type AdminView = {
  form?: FormEntry[];
  list: {
    columns: string[];
    hint?: string;
    search?: string[];
    tabs?: ListTab[];
  };
};
```

`applyFormView` throws for an unknown field, for a field placed twice and for a visible field that has no place. This is the most valuable line of the design: a new field of an entity stops the start until somebody decides where staff see it.

`technical`, `offForm` and `removed` keep three different intentions apart. A field that is only "hidden" tells the next reader nothing.

## 3. Components by type

Attach cells and inputs by a rule, not by hand: every date gets the same cell, every amount, every status, every percentage. A rule over all fields reaches the collections that arrive later. Let an explicit component win over the rule.

Two marker classes help the theme: one for text that people copy (codes, links, phone numbers; always left to right) and one for values that nobody may change (drawn as text, not as a locked box).

## 4. Work queues

One typed list says what waits.

```ts
type WorkQueue = {
  [Slug in QueueCollection]: {
    collection: Slug;
    stage: "waiting" | "ongoing"; // staff can act now | somebody else comes first
    status: NonNullable<Config["collections"][Slug]["status"]>;
    title: string;
  };
}[QueueCollection];
```

The type ties each status to its collection. The menu badges, the start page and the filtered links are derived from this list. A test compares its `waiting` rows with the statuses that have the event colour, in both directions.

Counting:

- filter by read permission first, because `payload.count` throws for a collection that the person may not read;
- give each count its own short transaction, so that one failure leaves the others alone;
- return `null` for a failed count;
- share one run per page load, keyed by plain values (stage and user id).

## 5. Start page

Put the work first and the numbers last: search, waiting work, ongoing work, oldest open records, then income and health for admins.

- One file knows the shape of Payload's dashboard. Everything else imports from it.
- Wrap the read of every widget: a time limit, a rethrow of Next's own errors with `unstable_rethrow`, one log line, and a card that says one sentence. An error in one widget otherwise breaks the page.
- Put mapping inside the protected read. Only what runs there is protected.
- Each card has a sentence for "nothing here". "No problems" may appear only when every check behind it could be read.
- Every number links to the list that holds exactly these rows. When no such list exists, show no link.

Reads for the panel are read-only, have a limit in the database that ends a little before the limit of the page, and never nest, because each one takes a connection from the pool that the public site uses too.

## 6. Action panels on a record

Four parts with one job each:

| Part                   | Job                                                                   |
| ---------------------- | --------------------------------------------------------------------- |
| hook (`useStaffPanel`) | loads the view, runs one deed at a time, refreshes, holds the refusal |
| container              | connects operations and hook                                          |
| pure view              | draws from data only, so that tests need no server                    |
| `nextStep` function    | status and permissions in, headline and main action out               |

Outcomes of a deed:

| Outcome                     | What the panel does                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Saved                       | short message; reads the panel, then the form, then the counts again                                           |
| Refused with a known reason | sentence beside the button; typed text stays                                                                   |
| Conflict                    | own sentence, and the page is read again, because the record moved on                                          |
| Never sent                  | says so; typed text stays                                                                                      |
| Unknown                     | says that nobody knows; removes the old view; a form that would do the deed twice closes and forgets its value |

After a possible save, an old view with working buttons is dangerous: it offers a deed that may already be done. Block the panel while the form below has unsaved changes, and keep the fields that the deed writes out of the form's own save.

## 7. List search

Payload searches for the whole text in one field, so "first name last name" and a phone number in another notation find nothing. A `beforeOperation` hook can put a better condition in the place of Payload's own search group:

- recognise the group exactly, at any place of the top-level `where.and`, and leave everything else alone;
- the same hook then serves reading, counting, bulk edit and bulk delete, so an action reaches exactly the visible rows;
- a text without a usable word must match nothing (`{ id: { in: [] } }`), never everything;
- the function that splits the words must be idempotent;
- the start page counts with the same function.

## 8. Texts

1. Write all texts in one copy file and let the owner approve them before the build.
2. Keep each label with its field. Keep texts of packages in one map by exact path, and stop the load for a missing or an unknown path.
3. Override Payload's own words in one map. Look up where each key is printed first: the same key often stands in two places.
4. Walk the built config in a test: every visible field, option, tab, section, block and page has a text in the right language; no old word; no help sentence on two screens without a listed reason.

## 9. Theme

- One file with raw values, one file for each area, and a file for styles outside any layer.
- Name the order of the layers in the first line that loads.
- Draw every page on the same two edges and test that with measurements.
- Set the size for touch by pointer type and width, 44 px for whatever a finger must hit.
- Cover with one look each: focus ring, refused field inside and outside an array, read-only, disabled, forced colours, reduced motion.
