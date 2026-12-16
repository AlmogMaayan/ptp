# backlog-run — spec delta (0078_02)

Reverses `/ptp:backlog-run`'s "no selector" stance.

Adds one per-invocation token, `ticket:<value>`, selecting a single ready entry to run.

This delta is authored against the state after `0078_01_rename-rounds-token-to-count`, so it references the renamed `count:` token throughout.

The requirement whose header names the old stance is removed and re-added under a header that names the new one, per the `0029_01`/`0078_01` rename precedent.

## REMOVED Requirements

### Requirement: The runner accepts no selector and no other per-invocation token

**Removed** because its header and body assert that the runner accepts no selector.

That stance is reversed and re-added under the header *The runner accepts an optional ticket selector and the `count:` token* in the ADDED section below.

## ADDED Requirements

### Requirement: The runner accepts an optional ticket selector and the `count:` token

`/ptp:backlog-run` SHALL accept the `count:{count}` token and an optional `ticket:<value>` selector token, and nothing else.

It SHALL accept no change id, no `epic:` / `story:` selector, and no `model:`, `fast:`, or `parallel:` token.

**The `ticket:<value>` token is owned by `ptp-backlog-run`**, following the ownership precedent by which `ptp-run-at-model` owns `model:`/`fast:` and this skill owns `count:`.

Its detect-then-validate recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule, and outer-session strip-before-use ordering are defined **by reference** to `ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated.

**One grammar delta from `count:` SHALL apply**: the `ticket:` body is either a single bare non-whitespace word or a **double-quoted string**, whose surrounding double quotes are stripped to yield `<value>`.  A double-quoted body is what lets a `title` containing whitespace be supplied.  The double-quoted body SHALL be consumed as a single unit before token candidacy is evaluated, so its interior text — including any substring resembling a `count:` or `ticket:` prefix — is literal `<value>` data and SHALL NOT participate in candidate detection, in the at-most-one-candidate rule, or in the `count:` mutual-exclusion check.

`<value>` SHALL resolve against the **recomputed ready set**, not the whole board, with deterministic precedence: it is matched as an exact board node `id` of a ready entry first, and only if none matches is it matched as an exact `title` of a ready entry.

The "GitHub id" a user supplies SHALL be the board item node `id` — the same opaque `ProjectV2Item` node id `/ptp:backlog-edit` takes and `/ptp:backlog` displays — never a human issue or pull-request number.

A selector that matches **no** ready entry SHALL **refuse**, naming the value and stating that it is not in the ready set, and SHALL run nothing.

A selector value that matches **more than one** ready entry by `title` SHALL **refuse** as ambiguous, naming the colliding entries' node ids so the user can re-select by id, and SHALL run nothing.

**`ticket:` and `count:` SHALL be mutually exclusive.** Supplying both SHALL **refuse**, naming both tokens, because a round cap is meaningless for a single selected epic and silently ignoring it would mislead the user — the same judgment recorded for `fast:on`.

When a `ticket:` selector is supplied and resolves, the runner SHALL run **exactly that one epic and then stop**.  Selector mode SHALL fix the **effective round cap at 1** with the selector as its source, so the existing loop-terminal ladder classifies a selector run **unchanged** and **no** additional loop-terminal state is introduced.

Backlog entry identifiers SHALL remain outside the `ptp-change-selector` grammar; the `ticket:` token is defined here and SHALL NOT be added to that grammar.  No artifact of this capability SHALL name a `BK-NNNN` identifier when stating this rule.

After `count:` is stripped, the residual argument text SHALL be matched against the `ticket:` grammar during the same residual-argument pass, and only text matching **neither** `count:` **nor** `ticket:` SHALL be a **refusal** that names the residue.

When a selector is in effect, the pre-run blast-radius announcement's projected epic list SHALL be the one selected epic and its cap source SHALL be the selector; the announcement's six-item shape SHALL be otherwise unchanged, and the terminal report SHALL state that a selector was in effect.

`README.md` SHALL document the `ticket:<value>` selector in the *Per-invocation switches* section, the `/ptp:backlog-run` command-catalog entry, and its Quick-reference line, naming `ptp-backlog-run` as the owning skill and stating that the selector runs a single ready entry chosen by its board node id or exact title.

#### Scenario: A selector runs one ready entry and stops

- **WHEN** `/ptp:backlog-run ticket:<node-id-of-a-ready-entry>` is invoked
- **THEN** that one ready epic runs through `/ptp:full`, the effective round cap is 1 with the selector as its source, and the run stops after it

#### Scenario: A title selector resolves by exact title

- **WHEN** `/ptp:backlog-run ticket:"Add dark mode"` names the exact title of exactly one ready entry and matches no ready entry's node `id`
- **THEN** the quotes are stripped, the value matches no node id, it matches that entry's title, and that one epic runs

#### Scenario: A selector for a non-ready entry refuses

- **WHEN** the selector value resolves to no ready entry — because it matches neither a ready entry's node `id` nor a ready entry's `title`, whether it matches an entry whose status is not `ready` or matches no entry at all
- **THEN** the command refuses, names the value as not in the ready set, and runs nothing

#### Scenario: An ambiguous title selector refuses naming node ids

- **WHEN** the selector value matches no ready entry's node `id` but matches the `title` of more than one ready entry
- **THEN** the command refuses as ambiguous and names the colliding entries' board node ids

#### Scenario: A quoted title containing a token prefix is literal

- **WHEN** `/ptp:backlog-run ticket:"Document count:3 usage"` is invoked and that string is the exact `title` of exactly one ready entry
- **THEN** the whole quoted string is the `<value>`, the interior `count:3` is literal title text rather than a `count:` token, no `count:` mutual-exclusion refusal fires, and that one epic runs

#### Scenario: A selector and a count token together refuse

- **WHEN** `/ptp:backlog-run ticket:<id> count:3` is invoked
- **THEN** the command refuses, names both tokens, and runs nothing

#### Scenario: Unrecognized residual text still refuses

- **WHEN** argument text remains after `count:` and `ticket:` are stripped
- **THEN** that residue is a refusal that names it, and the run does not proceed

#### Scenario: The selector is documented in the README

- **WHEN** a user reads the README *Per-invocation switches* section and the `/ptp:backlog-run` catalog entry
- **THEN** the `ticket:<value>` selector is documented as running a single ready entry chosen by board node id or exact title, with `ptp-backlog-run` named as the owning skill
