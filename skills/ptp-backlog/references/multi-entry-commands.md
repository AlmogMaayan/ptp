> Loaded from skills/ptp-backlog/SKILL.md when: running `/ptp:backlog-add-multiple` or `/ptp:backlog-draft-to-ready`.

## Multi-entry commands

Both commands drive several write operations off one main run. Each operation is one operation of the ordered write sequence, with its own pre-dispatch snapshot, pre-write field check, and write journal.

### Hard rules for both

- The command is autonomous: ask no clarifying question and pause for no approval.
- Do not chain `/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step after the operations settle.
- Do not commit and do not archive.
- Settle the operations sequentially and fail-stop: on the first operation that does not settle, halt with no compensating write.
- Do not claim a mid-run failure left the store unchanged.

### `/ptp:backlog-add-multiple` — add several entries

Inside the main run, segment the free-text request into N self-contained deliverable-epic descriptions autonomously, imposing no delimiter grammar.

For each description in order, persist it exactly as `/ptp:backlog-add` persists one entry: an item creation carrying the composed title and body, then `status: backlog` as the single commit. A request that segments to exactly one description is created as one operation, behaving as `/ptp:backlog-add`.

On a halt, report the failing operation's verdict, name the entries already created by `id`, `title`, and `status: backlog`, and report the remaining descriptions as not-attempted.

**Report.** For each settled entry, report its `id`, `title`, and `status`, and state that the entry is not yet ready to run. Name `/ptp:backlog-edit` performing `backlog` → `ready` as the promotion that makes `/ptp:backlog-run` able to take it — citing the status-transitions table's row, never copying it.

### `/ptp:backlog-draft-to-ready` — promote every parked entry

Inside the main run, read the board and validate it through the store's writer-eligibility rule. Refuse past any fatal problem. Proceed over every structural defect, and name every outstanding structural problem in the report.

Enumerate every entry whose `status` is `backlog` — the enum's starting status, which the user calls "draft" — and perform one `backlog` → `ready` transition per such entry. Touch no entry in any other status. The selection predicate is a single equality on `status`.

Each promotion is its own operation: the item already exists, no payload row changes, and `status: ready` is written as the single commit, exactly as `/ptp:backlog-edit` performs the same row, unconditionally and guard-free. No operation carries more than one `status` write.

The command adds no guard of its own. An entry a concurrent edit has moved out of `backlog` fails the `status` pre-write field check and halts its own operation.

Run the operations in enumeration order. On a halt, entries already promoted remain `ready`. A board with no `backlog` entry is a reported no-op, not a defect.

**Report.** Name each entry's outcome and, on a halt, the halting entry with its reason. Scope the refusal-writes-nothing guarantee to the backlog store, since the outer-session branch guard may already have cut a feature branch.
