# backlog-run — delta for 0045_01_node-id-entry-identity

The runner owns no ordering rule of its own, so what changes here is the **wording** that names
`ptp-backlog`'s *ascending-numeric-id order*, a rule that no longer exists — in the ready-set requirement,
in the load-and-validate gate's rationale, and in the README catalog entry — plus the runner's no-selector
rule, which names `BK-NNNN`, and the load-and-validate gate's singular *the writer-eligible structural
defect*, which this change replaces with the plural form.

**Out of scope here.** The load-and-validate requirement below still describes the store as
`openspec/backlog.json`. That wording was already stale before this change (`0042_03` moved the store to a
GitHub Projects board) and is reproduced verbatim rather than silently repaired, this change touching only
what the identity substitution invalidates.

## MODIFIED Requirements

### Requirement: Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined

The runner SHALL compute the ready set and its order using the definition **owned by the
`ptp-backlog` skill** — the `backlog` capability requirement *"The ready set and its deterministic
order are defined once over the produced document"*, which obliges any backlog runner to **reference**
that definition rather than restate it.

`skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md` SHALL therefore carry **no**
independent readiness rule, ordering rule, or determinism claim of their own. Each SHALL cite
`ptp-backlog` as the owner and send the reader there — the same by-reference discipline the `rounds:`
grammar uses toward `ptp-run-at-model`. Two owners of one rule is exactly the enumeration drift this
repo forbids, and it would let `/ptp:backlog` and `/ptp:backlog-run` drift into disagreeing about
which epics are ready.

The runner SHALL add no ordering semantics on top of that definition and SHALL introduce no
additional sort. It SHALL carry **no antichain reading note**: that note existed to tell an
implementer that a topological ordering constrained nothing *within* a ready set, and `ptp-backlog`'s
definition performs no topological pass at all, so the note now explains a mechanism that does not
exist.

No artifact of this capability SHALL name **ascending numeric backlog-id order**, **`BK-NNNN`**, or an
allocated identifier when describing what the runner consumes; where it must characterize the order at
all it SHALL do so by citing `ptp-backlog`'s canonical order rather than by naming a key.

What this capability owns is only what is genuinely the runner's: the `rounds:` token, the
recompute-after-every-epic loop, the per-epic inline `ptp-full` invocation, the halt gate, the status
write-back, the terminal-state classification, and the terminal report.

#### Scenario: The runner cites the ready-set rule instead of restating it

- **WHEN** a reader looks up how the runner decides which backlog epics are ready and in what order
- **THEN** `skills/ptp-backlog-run/SKILL.md` points at the `ptp-backlog` skill's ready-set and
  ordering definition, and contains no readiness rule or ordering rule of its own

#### Scenario: The runner and the read-only view can never disagree

- **WHEN** `/ptp:backlog` and `/ptp:backlog-run` are run over one document produced by a single read
- **THEN** both compute the identical ready set in the identical order, because both read the single
  definition `ptp-backlog` owns

#### Scenario: No antichain note, no extra sort, and no named ordering key are carried

- **WHEN** an implementer orders a computed ready set
- **THEN** `ptp-backlog`'s canonical order alone determines it, no additional sort is introduced, no
  antichain reading note appears in the skill, and no artifact of this capability names an
  ascending-numeric-id order

### Requirement: The runner accepts no selector and no other per-invocation token

`/ptp:backlog-run` SHALL accept the `rounds:{count}` token and nothing else. It SHALL accept no change
id, no `epic:` / `story:` selector, no **backlog entry identifier of any form**, and no `model:`,
`fast:`, or `parallel:` token.

Backlog entry identifiers SHALL remain outside the `ptp-change-selector` grammar, and *which* epics run
SHALL remain the ready set's answer rather than the caller's. No artifact of this capability SHALL name
a `BK-NNNN` identifier when stating this rule.

After `rounds:` is stripped, any remaining non-whitespace argument text SHALL be a **refusal** that names
the residue, rather than being ignored.

#### Scenario: An entry identifier is not an accepted argument

- **WHEN** `/ptp:backlog-run` is invoked with a board item node id as an argument
- **THEN** it refuses, naming the residual argument text, and runs nothing

#### Scenario: A valid rounds token is the only accepted argument

- **WHEN** `/ptp:backlog-run rounds:3` is invoked
- **THEN** the token is parsed and stripped, no residue remains, and the run proceeds

### Requirement: The backlog is loaded and validated before any epic runs

After the branch guard, `/ptp:backlog-run` SHALL read and validate `openspec/backlog.json` through
the `ptp-backlog` skill, which owns the file location, schema, IO protocol, and validator.

- An **absent file, or a file holding zero epics**, SHALL be a **STOP** reported as a clean no-op
  **with respect to `openspec/backlog.json`** — not a defect — pointing the user at
  `/ptp:backlog-add`.
- **Any** problem the `ptp-backlog` validator reports SHALL be a **STOP** naming that problem by its
  `ptp-backlog` code. The runner SHALL never guess past one. This capability SHALL NOT reproduce the
  validator's problem-code vocabulary — that enumeration is `ptp-backlog`'s, and a partial copy here
  would be exactly the enumeration drift this capability avoids elsewhere.

This posture is **deliberately stricter than the writer-eligibility rule**, and SHALL be stated as
such rather than left to look like a contradiction. That rule permits a writer to proceed over **every
structural defect** — the whole structural class being writer-eligible — so that the **repair**
path stays reachable: `/ptp:backlog-edit` is the repair tool and must not be locked out of the write
that fixes the defect. The runner is not a repair tool. No artifact of this capability SHALL refer to
*the writer-eligible structural defect* in the singular.

The ground for the stricter posture SHALL be stated as **`status`**, not as the dependency graph: the
runner consumes `status` to compute the ready set, which under `ptp-backlog`'s definition is the
`pending` entries in that skill's **canonical order**, and a `malformed-entry` covers an **out-of-enum
or unset `status`** — so that defect corrupts the runner's *input*, not merely its output. A runner that
guessed past an unreadable `status` could take an epic that is not `pending`, or skip one that is.
`ptp-backlog`'s own view requirement is already calibrated against this posture, withholding the
ready set on the same problems "so that the view can never present a ready set that a backlog runner
would refuse to consume". Declining an eligibility that is granted is therefore the designed
behavior, not an oversight.

**Scoping of every STOP from this gate onward.** The `ptp-branch-guard` preamble has already run and
MAY have stashed the working tree and cut a feature branch. Every "nothing was written" guarantee at
or after this gate SHALL therefore be scoped to `openspec/backlog.json`, and no such STOP SHALL be
described as having left the repository untouched. The two aborting preconditions run **before** the
guard precisely to keep that window as small as the ordering allows.

#### Scenario: An empty backlog is a no-op, not an error

- **WHEN** `openspec/backlog.json` is absent or holds no epics
- **THEN** the command STOPs, states that the backlog is empty, recommends `/ptp:backlog-add`,
  reports no defect, and does **not** claim the repository is untouched — the branch guard may
  already have cut a branch

#### Scenario: The runner declines an eligibility the writer rule grants it

- **WHEN** the backlog carries a `malformed-entry` on `status` that `/ptp:backlog-edit`
  would be permitted to write past
- **THEN** the runner STOPs anyway, naming the defect, and states that it consumes `status` to compute
  the ready set rather than repairing the store — so the stricter posture is visible as a decision
  rather than read as a conflict with the writer-eligibility rule

#### Scenario: A hand-edited out-of-enum status stops the run

- **WHEN** an entry's `status` is not one of the five enum values
- **THEN** the command STOPs naming the `malformed-entry`, and no epic is marked `in-progress`

### Requirement: The runner is documented in the README

`README.md` SHALL document `/ptp:backlog-run`:

1. a **command catalog** entry in the established bold-command + em-dash format, stating that the
   command runs backlog epics through `/ptp:full` in the **backlog's canonical order**, five per
   invocation by default, halts on non-convergence, and never commits or archives. It SHALL NOT
   describe the order as a dependency order, and SHALL NOT name an ascending backlog-id order or any
   other ordering key, that key being `ptp-backlog`'s to state;
2. a **Quick-reference card** line for `/ptp:backlog-run [rounds:{count}]`;
3. a **`rounds:{count}` bullet in the *Per-invocation switches* section**, stating the default of 5,
   the positive-integer body, that it is token-only with no configuration key, and pointing at
   `skills/ptp-backlog-run/SKILL.md` as the owning skill;
4. a **Skills-table row** for `ptp-backlog-run`;
5. a **version-history** entry.

`.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL each take a **patch version
bump** and **no other change**. In particular the manifests SHALL remain command-free, per the
plugin's auto-discovery mechanism: neither file gains a command list entry for `/ptp:backlog-run`.

#### Scenario: The catalog entry names the order by reference

- **WHEN** a reader looks up `/ptp:backlog-run` in the README command catalog
- **THEN** the entry says the runner takes ready epics in the backlog's canonical order, names no
  ascending-backlog-id order, and does not call it a dependency order

#### Scenario: The manifests change only in their version field

- **WHEN** this capability's manifest edits are inspected
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` differ only by a patch
  version bump, and neither has gained a command registration

#### Scenario: The switches section lists `rounds:`

- **WHEN** a user reads the *Per-invocation switches* section
- **THEN** `rounds:{count}` is listed alongside `fast:` and `model:`, with its default of 5 and its
  owning skill named
