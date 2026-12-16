opus.medium

Twelve tasks (0 through 11) across three prose contracts (`ptp-backlog-write`, `ptp-backlog-run`, `ptp-backlog-continue`),
four command files, and two spec-delta capabilities. **Opus** on blast radius and on the trap density: the
word being re-pointed appears in four distinct senses across the same files — a `status` value, a per-slice
bucket name (`applied (review pending)`), an English adjective (*a pending run baseline*), and a settling
destination that resolves to **`backlog`** rather than `ready` in two places. The single most likely wrong
implementation of this change — a global find-and-replace — is also the fastest one, and it silently
inverts the behavior the slice exists to establish (`/ptp:backlog-add` would keep producing runnable
entries) while corrupting two names that are not statuses at all. A weaker model that reads *rename
`pending` to `ready`* off the title will do exactly that.

**medium**, not `high`, because the **round-down trigger fires**. Every judgment call is already made and
written down: `design.md` §1 is a complete occurrence-to-value substitution table with a stop rule for any
occurrence it does not cover; §2 and §3 justify the two `backlog` destinations; §4 fixes the count-neutral
phrasing; §5 supplies the rebuilt worked example; §6 fixes the delta shape; §7 rules on positional row
citations; §8 lists the forbidden moves.
`tasks.md` names, per task, the file, the section, the concrete edit, and an `rg` verification, and opens
with a gate task that STOPs if `0046_01` did not land as contracted. The implementer transcribes decisions
rather than making them, which is precisely the condition the trigger describes. The spec deltas are
already written, so the largest volume of text in the change is not the implementer's to author at all.

The residual risk is executional — a citation drifting into a restatement of `0046_01`'s table, a protected
`pending` swept up, a status count reintroduced — and the per-task greps plus task 10's consistency sweep
are built to catch each. `high` is one step above where the trigger lands: there is no concurrency, no
security surface, no data migration performed here, no new rule, no new refusal, and the store itself is
untouched.
