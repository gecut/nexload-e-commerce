# Payload traps

Established on Payload 3.94.2 with Next 16. The evidence column says how: **source** means read in the installed package, **measured** means seen in a running panel. Other words in the column mean that the row is weaker than that. On another version, repeat the check before you rely on a row.

## Fields and forms

| What happens                                                                                                                                                      | Evidence                                             | What to do                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| A custom `Field` gets `readOnly` from the form and the permissions, not from `admin.readOnly`. A field that was locked becomes editable when it gets a component. | source: `renderField.js` in `@payloadcms/ui`         | Pass `readOnly` in `clientProps` when `admin.readOnly` is set.                                           |
| `admin.condition` makes stored columns nullable, for the field and for everything in a named group.                                                               | source: `traverseFields.js` in `@payloadcms/drizzle` | Conditions only on unnamed containers. Run the migration check.                                          |
| A plain `Error` from a field schema or validator answers 500 without a reason.                                                                                    | measured                                             | Return the message, or report an issue of the schema library.                                            |
| The cell of a `ui` field is drawn on the form too, without `rowData`.                                                                                             | measured                                             | Return `null` without `rowData`. Set `disableListColumn` and `disableBulkEdit` when it has no use there. |
| A form sends all its fields, also those that an action changed meanwhile.                                                                                         | measured                                             | Leave fields that an action writes out of the form, or refuse them on the server.                        |
| `admin.description` of a collection is printed in the list and on each document.                                                                                  | source: `views/List` and `renderDocumentSlots.js`    | Write it for one of the two and hide it in the other.                                                    |
| Payload has no jump to the first wrong field after a refused save. On a long or tabbed form the person sees only a toast.                                         | measured                                             | A small client component in `beforeDocumentControls` that opens the tab and moves the focus.             |
| Creating a record of a collection with autosave stores an empty draft at once.                                                                                    | measured                                             | Decide whether autosave is worth it; tell the owner.                                                     |

## Lists

| What happens                                                                                                     | Evidence                                            | What to do                                                      |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------- |
| `limit` and `sort` in the URL of a list are saved as a preference of the person.                                 | source: `views/List/index.js` in `@payloadcms/next` | Links from menu and widgets carry only `where`.                 |
| Column preferences survive a redesign: people with old preferences see old columns.                              | measured                                            | Tell them where the reset is on their account page.             |
| A refused bulk edit shows a count and never a reason or a field.                                                 | source: `collections/endpoints/update.js`           | Prevent the fault earlier; keep locked fields out of bulk edit. |
| Bulk edit puts the search group first in `where.and`, list and bulk delete put it last.                          | source and a recorded request                       | A search hook looks at every place.                             |
| A relation in a list reads its name only when the row is on the screen.                                          | source: `RelationshipCell`                          | Scroll before a screenshot.                                     |
| Counters, row names of arrays and the lock dialog have fixed formats, some with Latin digits or an `en-US` date. | source                                              | Tell the owner; do not build around it one place at a time.     |

## Menu, dashboard and pages

| What happens                                                                                                                                             | Evidence                          | What to do                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------- |
| Next renders the not-found page beside every page, with its own `user` and `permissions` objects.                                                        | measured with an SQL log          | Key a React `cache` by id, not by object.                                                          |
| The menu closes itself up to 1440 px, and a closed menu is `inert`: visible, but unreachable.                                                            | source: `elements/Nav`            | One client component keeps it open where it stands beside the page. Look at it after each upgrade. |
| The dashboard with widgets is marked experimental. Payload pushes a widget of its own into the array that you pass.                                      | source: `config/sanitize.js`      | Pass a copy. Keep the shape in one file.                                                           |
| Anybody who is signed in can ask the server for a widget by slug, whatever the layout says.                                                              | source: `renderWidgetServerFn.js` | Check the role in the widget.                                                                      |
| An error in an async widget breaks the start page: Payload's own `try` ends before the component runs. Next also throws errors of its own for redirects. | source: `renderWidgetServerFn.js` | Catch, call `unstable_rethrow` first, then show a card with a sentence.                            |
| Menu groups follow the first collection that Payload meets in each group.                                                                                | source                            | Sort the collections by group.                                                                     |
| The order of the collections decides which of two colliding index names gets the suffix `_1` in PostgreSQL.                                              | measured with the migration check | Run the migration check after each move.                                                           |

## Styles

| What happens                                                                                                                                                             | Evidence            | What to do                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | --------------------------------------------------------- |
| Payload's styles stand in the layer `payload-default`. The first mention of a layer sets its place, and `next dev` and `next build` load the files in a different order. | measured            | First line that loads: `@layer payload-default, payload;` |
| Styles without a layer beat every layer. Some of Payload's own and those of embedded packages (calendar, select, code editor, toast) have none.                          | source and measured | A separate sheet without a layer, for these only.         |
| A document tab is `.doc-tab`, not a list item.                                                                                                                           | source              | Test selectors on a page that has versions.               |
| In an array, a selector with `:not(.error)` also matches through the outer field.                                                                                        | measured            | Match the direct child.                                   |
| A checkbox cell is a `code` element.                                                                                                                                     | source              | Reset its font.                                           |

## Hooks and access

| What happens                                                                                                                                                                                       | Evidence           | What to do                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------------------- |
| Payload removes from the `user` object of the panel what the person may not read. A later read rule on `role` breaks every role check in the panel.                                                | source             | Keep role and status readable for oneself.         |
| The Local API ignores access rules unless `overrideAccess: false` is passed. A nested call in a hook with `overrideAccess: false` fails with `Forbidden` when a script without a user triggers it. | measured in a seed | Give scripts a documented context flag, or a user. |
| `payload.count` and `find` throw `Forbidden` instead of returning nothing.                                                                                                                         | measured           | Filter by permission before the call.              |

## Building and running

| What happens                                                                                  | Evidence                            | What to do                                                                 |
| --------------------------------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------- |
| `next build` can end with exit code 0 although the config of the panel throws while it loads. | measured with a broken text map     | Run `payload generate:importmap` or the tests before the build, in CI too. |
| `next dev` of a large panel ends with "heap out of memory" at 1.5 GB.                         | measured on 8 GB                    | Look at a production build with `next start`.                              |
| A component that is missing in the import map cannot be drawn.                                | Payload documentation, not measured | `payload generate:importmap`; commit the file as generated.                |
| Pages for an empty database (first account) have a layout of their own.                       | not seen running                    | Look at them once before the first installation.                           |
