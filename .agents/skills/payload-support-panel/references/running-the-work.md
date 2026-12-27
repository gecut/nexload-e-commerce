# Running the work

The order of work for a whole panel, and what each phase must prove. For a single change `SKILL.md` is enough.

## 1. Look before designing

- Open every screen as every role, and write down what the person needs there and what is in the way.
- Read the code of the operations: which status changes exist, who may do them, what is sent to the customer.
- List settings and fields that no code reads. A panel full of switches without effect destroys trust.

Done when every screen has a line: keep, change, hide, remove.

## 2. Settle with the owner

Ask only for what the owner alone knows. Useful questions:

- Who opens the panel every day, and what do they do first?
- Which words does the team use for each thing? Take theirs, not the names in the code.
- May an employee cancel, refund, see income, see personal data?
- Which look is wanted, in one sentence?

Everything that needs a stored change, a new access rule or a new behaviour goes on a list for the owner. The redesign goes on without it.

## 3. Write three documents

1. **Design**: foundation (tokens, sizes), shell, start page, main work screen, forms and lists, texts, and numbered checks at the end that prove it works.
2. **Copy file**: every text, with its place. The build copies from it word for word.
3. **Plan**: tasks with files, tests and interfaces, and a ledger of the names that several tasks share.

Done when each check in the design names a page, a role and a visible result.

## 4. Build in this order

| Phase                                                      | Why here                                             |
| ---------------------------------------------------------- | ---------------------------------------------------- |
| 1. Repairs: dates, percentages, messages, one field walker | Faults in the base show on every later page          |
| 2. Tokens, frame, menu                                     | Every page inherits them                             |
| 3. Start page, queues, search                              | Gives daily value first and settles the queue list   |
| 4. The main work screen with its actions                   | The riskiest logic, on a finished frame              |
| 5. All other forms and lists                               | Repetition of settled patterns                       |
| 6. Texts, and the tests that guard them                    | Words settle last, and the tests see the whole panel |

A shared package that must change gets a trial first: pack its local version, build the panel against the tarball on a branch, repair what shows up, and publish once.

## 5. Review what tests cannot see

- One person or agent builds a task, another one reviews the diff against the design. The builder's own look does not count.
- A review of the whole phase follows the reviews of its tasks. In the first project it found faults in every phase that the single reviews had passed, because they lay between two tasks.
- Look at pictures of every changed page. A diff does not show ugly.
- Ask of each action: what if it is clicked twice, if the answer gets lost, if a colleague was faster, if the page is an hour old?
- After three repairs of the same kind that each bring a new fault, change the approach. A calendar that scrolled into view failed three times; one that opens upward moved nothing and was right at once.
- Write each decision down with its reason and its cost if wrong, in a file that is in version control. A ledger in an ignored folder is lost with the folder.

## 6. Check mechanically

Worth a script in any project:

- **Edges.** On each page, at 390, 768, 1024, 1025, 1280, 1281 and 1440 px and for each role: every part of the page starts and ends on the same two lines, one pixel of tolerance; no page is wider than the window; drawers and bulk upload included. Test each breakpoint and the pixel after it.
- **Pages.** Every menu entry for each role answers 200, with no console error.
- **Numbers.** Each count on the start page equals the total of its list.
- **Texts.** The walk over the built config from the config patterns.
- **Schema.** The migration check creates no file, as long as the work changes presentation only.

Sample data must hold every status, a long name, an empty optional field and a record without a picture. Create it with a script that can also remove it.

## 7. Hand over

- A guide for the next developer: where each thing lives, recipes with the check that goes red, decisions that look like mistakes, open decisions of the owner.
- A list of what was not looked at: browsers, screen readers, real phones.
- For the staff: old column settings must be reset once.
