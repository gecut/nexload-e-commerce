---
name: payload-support-panel
description: Use when designing, building or changing a Payload CMS admin panel for staff without technical knowledge (support, sales, content, operations) - ordering forms and lists, a start page with widgets and work queues, a menu with counts, action panels on records, Persian or RTL texts, and the panel's theme CSS. Also use when a Payload panel behaves strangely after an upgrade or differs between next dev and next build. Not for storefront UI, collection modelling or plain field factories.
---

# Payload support panel

## Purpose

Turn Payload's generic admin into a tool in which a person without technical knowledge finds the waiting work, does it, and always reads the truth about what happened.

The method was proven on one shop panel of about 40 screens and two roles, on Payload 3.94.2, Next 16, React 19 and PostgreSQL. Facts about Payload in the references carry that version and how they were established: check them again on another version.

## Trigger boundary

- Use it for the panel as a whole or for one part: form order, list columns, menu, start page, action panels, texts, theme.
- Use the collection-design skill for what is stored, the field skills for single field types, and the operations skills for the server side of an action.

## Source of truth

1. The project's own guide to its panel, when one exists. It names the files and the settled decisions.
2. The installed source under `node_modules/payload` and `node_modules/@payloadcms`. Read it for every claim about what Payload does with a value: the documentation leaves most of the panel's behaviour out.
3. This skill.

## Decision flow

1. **Who opens this screen, and for which task?** Write one sentence for each role. A field or a button that serves none of the sentences leaves the screen.
2. **Is it presentation or behaviour?** Order, texts, colours and links change freely. A stored field, an option value, an access rule or a migration needs the owner's yes, in a task of its own.
3. **Config, plugin or component?** Take the first that works: a config property; a rule in the presentation plugin that covers every collection; a component in one of Payload's slots; a replaced view. A replaced view breaks with upgrades, so it needs a reason in writing.
4. **Does the decision already have a home?** Extend the file that holds this kind of decision. See [config patterns](references/config-patterns.md).
5. **What does the person see when it fails?** Settle the empty, failed, refused and unknown states before the good one.

## Invariants

- **One home.** Every kind of decision (form order, list columns, menu group, status colour, waiting work, words, raw colours) stands in exactly one typed file. Menu, start page and lists are derived from it.
- **Fail at load.** An unknown name, a field placed twice, a visible field left out or a missing text throws while the config loads.
- **Unknown is a state.** A count that failed is `null` and shows a question mark. An action whose answer got lost says that nobody knows whether it is saved. Neither turns into 0 or "failed, try again".
- **The next step is one button.** The server says which actions exist; the panel draws the main one first and hides the ones that have no use on this record.
- **One colour means one thing.** The event colour belongs to work that waits for this person. Status colour and queue list are held together by a test.
- **Nothing moves under the pointer.** Late content keeps its place, popups flip instead of scrolling.
- **Access is checked on the server.** Hiding is for calm, not for safety. Widgets, cells and SQL reads check the role themselves.
- **Plain words.** One word for each thing, fixed in a copy file before the build, tested for old and foreign words.

## Workflow

For a whole panel read [running the work](references/running-the-work.md) first: it holds the order of phases, the questions for the owner and the reviews that found the real faults.

For one change:

1. Find the home of the decision and change it there. Done when no second place describes the same thing.
2. Write the failing test first for logic: next step, money, dates, search, role filters. Done when it was red for the right reason.
3. Before you touch a slot, a hook, the dashboard or a stylesheet, read [Payload traps](references/payload-traps.md). Done when each trap that names your subject is answered.
4. Open the changed pages in a production build, as every role, at a phone width and a desktop width. Try a refused save, an empty list and a long name. Done when you looked at the pictures, not only at measurements.
5. Run the schema check: creating a migration produces no file for a change of presentation, and only the intended change for a change of the data.

## Anti-patterns

| Anti-pattern                                                     | Instead                                                                      |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Order and columns written inside each collection file            | One view entry for each screen, applied by a plugin                          |
| A help sentence under every field                                | A better label; help only where a mistake is likely                          |
| `count ?? 0`                                                     | `null`, a question mark and one log line                                     |
| A widget that hides itself for the wrong role in the layout only | The widget checks the role, because anybody signed in may ask for it by slug |
| A toast "saved" after a request that timed out                   | A sentence that asks the person to look first                                |
| `admin.condition` on a named group                               | The condition on an unnamed section, row or tab                              |
| A CSS fix that was seen only in `next dev`                       | The layer order named first, and a look at the build                         |
| A look at a screen as admin only                                 | Every role, because permissions change what stands beside what               |

## Verification

- [ ] The config loads, and it stops when you leave one visible field out of a form.
- [ ] Each status with the waiting colour has a queue, and each waiting queue has the colour.
- [ ] Every number on the start page equals the list behind its link.
- [ ] No text of the panel is in the wrong language, and no old word is left.
- [ ] The migration check creates no file, or only the change that the task asked for.
- [ ] Pictures of the changed pages exist for each role at two widths, and somebody looked at them.

## Reference routing

- [Config patterns](references/config-patterns.md): the presentation plugin, view entries, queues, start page, action panels, search, texts, theme, with the types to copy.
- [Payload traps](references/payload-traps.md): what Payload does that no documentation says, with version and evidence.
- [Running the work](references/running-the-work.md): phases for a whole panel, questions for the owner, reviews, checks.
