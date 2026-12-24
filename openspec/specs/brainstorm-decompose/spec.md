# brainstorm-decompose Specification

## Purpose
TBD - created by archiving change 0070_01_brainstorm-decompose-command. Update Purpose after archive.

## Requirements

### Requirement: `/ptp:brainstorm-decompose` decomposes into per-slice brainstorms

ptp SHALL provide a command `/ptp:brainstorm-decompose` that takes a free-text request, an existing
change id, or an epic container id for an oversized change and decomposes it into a set of coherent,
independently-shippable slices — under one freshly allocated epic, or, for a container id, under that
container's epic — writing **only** `brainstorm.md` into each slice's `openspec/changes/<slice-id>/`
folder. It SHALL NOT produce `proposal.md`, `design.md`, `tasks.md`, spec deltas, or `effort.md` for
any slice — those remain a later `/ptp:plan <slice-id>` per slice. On a fresh split it SHALL also
write the epic's decompose capsule into the new epic's container, per the `change-selector`
capability's fresh-split container requirement.

The command SHALL be a **self-owning** command: `skills/ptp/SKILL.md` SHALL map
`commands/brainstorm-decompose.md` to itself, and `scripts/check-prompt-budgets.js` SHALL carry an
`ordinary-command-body` exemption for it, as it does for every other self-owning command. The command
SHALL NOT gain a `model:` override token.

It SHALL run fully autonomously end to end — no mid-flow clarifying questions — the same contract as
`/ptp:plan-multiple`.

#### Scenario: Each slice folder is born holding only brainstorm.md

- **WHEN** `/ptp:brainstorm-decompose` splits a request into three slices
- **THEN** each `openspec/changes/<slice-id>/` folder holds `brainstorm.md` and no `proposal.md`,
  `design.md`, `tasks.md`, spec delta, or `effort.md`

#### Scenario: The command is registered self-owning

- **WHEN** the router `skills/ptp/SKILL.md` is read
- **THEN** it maps `commands/brainstorm-decompose.md` to `commands/brainstorm-decompose.md`, and the
  command carries an `ordinary-command-body` exemption in `scripts/check-prompt-budgets.js`

### Requirement: brainstorm-decompose runs three outer-session beats, swapping the per-slice writer

`/ptp:brainstorm-decompose` SHALL reuse `/ptp:plan-multiple`'s three-beat structure, citing the
shared machinery rather than restating it:

1. **Beat 1 — outer session:** parse and strip any direct-invocation `parallel:on|off` token per the
   `ptp-parallel-fanout` grammar, allocate one fresh epic via `ptp-change-selector` §4 — or, for an
   epic container id, allocate none — run the `ptp-branch-guard` preamble once, and gather read-only
   input. An existing change id/folder, including a container, SHALL be read as decompose input only
   and SHALL NOT be modified or deleted.
2. **Beat 2 — one `ptp-run-at-model` main run at the `opus.high` target:** an autonomous decompose
   brainstorm via `ptp-brainstorming`, then a split-or-fall-back decision, ending in the structured
   return below. Beat 2 SHALL perform no per-slice work and SHALL delete nothing. On a fresh split
   its one write SHALL be the new epic container's `brainstorm.md`, made before any member starts.
3. **Beat 3 — outer session:** one `/ptp:brainstorm` main run per slice, joined, then the report.

Each beat-3 member SHALL be exactly one `ptp-run-at-model` main run started by the outer session, at
its own target (or the `codex.model`/`codex.reasoningEffort` equivalent), running
`/ptp:brainstorm`'s steps **inline** in its own context. The member prompt SHALL carry the slice id
(fully-formed, so `/ptp:brainstorm` preserves it), its scope paragraph, its dependency notes, the
epic container id as read-only context when one exists, and the directives to run inline, invoke
`ptp-run-at-model` for nothing, start no further main run, treat its `ptp-branch-guard` check as a
no-op and not launch `ptp-branch-prep`, and not run `/ptp:plan` or `/ptp:apply`. Because the input
is never modified or deleted, the command SHALL carry **no** re-cut mode, **no** preserve/delete
step, and **no** guaranteed-abort STOP.

#### Scenario: Per-slice brainstorms run in the outer session

- **WHEN** `/ptp:brainstorm-decompose` reaches per-slice brainstorming
- **THEN** the runs are started by the outer session, one `/ptp:brainstorm` main run per slice, rather
  than by the beat-2 subagent — so no member is a second nesting level

#### Scenario: An existing input folder is never deleted

- **WHEN** `/ptp:brainstorm-decompose` is given an existing change id whose folder holds artifacts
- **THEN** that folder is read as decompose input only and is neither modified nor deleted, and the
  slices are written into freshly allocated `XXXX_NN_` folders

#### Scenario: Each member runs at its own target

- **WHEN** no `models.brainstorm` entry is set and two slices score `sonnet.high` and `opus.high`
- **THEN** their members run at those two targets, and each target line starts with its slice id

### Requirement: Beat 2 returns a parseable slice list or a fallback sentinel

Beat 2 SHALL end by returning either an ordered slice list or a fallback marker. The slice-line
grammar, the ascending-and-unique story-order rule, the `depends:` dependency syntax, the
first-two-`|` scope parsing, the "≥ 2 slices is a split" rule, and the full refusal list SHALL be
**identical to `/ptp:plan-multiple`'s Beat-2 return contract**, which the command SHALL cite as owner
and SHALL NOT restate. The sentinel tokens SHALL differ: the split form begins with
`BRAINSTORM-DECOMPOSE-SLICES` and the fallback form with `BRAINSTORM-DECOMPOSE-FALLBACK`. These
sentinels SHALL be the internal beat-2 → beat-3 handoff only and SHALL NOT be a caller-facing return
format.

On the fallback path the outer session SHALL invoke `/ptp:brainstorm` **once** with the payload — not
`/ptp:plan` — as an ordinary top-level command invocation, and report that no split was needed.

#### Scenario: A well-formed slice list drives the members

- **WHEN** beat 2 returns `BRAINSTORM-DECOMPOSE-SLICES` followed by three well-formed slice lines
- **THEN** beat 3 runs one `/ptp:brainstorm` member per listed slice, using each line's id,
  dependencies, and scope

#### Scenario: The fallback sentinel runs a single brainstorm

- **WHEN** beat 2 decides the work is one coherent unit and returns `BRAINSTORM-DECOMPOSE-FALLBACK`
- **THEN** the outer session invokes `/ptp:brainstorm` once with the returned payload and reports that
  no split was needed

#### Scenario: An unparseable return is a refusal

- **WHEN** beat 2's return carries no recognized sentinel, or `BRAINSTORM-DECOMPOSE-SLICES` with fewer
  than two slice lines, a duplicate slice id, or a forward/self dependency
- **THEN** the command reports a refusal and stops, rather than brainstorming a partial set

### Requirement: brainstorm-decompose fans out, joins, and reports deterministically

`/ptp:brainstorm-decompose` SHALL run beat-3's members under the `ptp-parallel-fanout` contract,
citing it for the four safety conditions, the effective-parallel resolution, the cap and batching,
the aggregation rule, and the join-then-gate rule rather than restating them. Condition 1 SHALL be
established by each member writing only within its own pre-allocated
`openspec/changes/<slice-id>/brainstorm.md`, with no other shared path written. Members SHALL run
serially in ascending story order by default and fan out only when the effective decision is `on`
and all four conditions hold; failure handling SHALL be join-then-gate on both paths.

The command SHALL append no per-slice cross-reference and SHALL create no umbrella decomposition
document; the split's rationale and dependency edges appear in the terminal report and each slice's
own scoped brainstorm.

The command MAY supply its beat-1 `openspec list` / `openspec list --specs` capture as
`ptp-run-at-model`'s optional part (f) to members started before any member has written, and SHALL
supply none under `roles.main=codex`.

After every member returns, the report SHALL be sorted by **ascending change id** and SHALL list every
slice's scope and dependencies, every unsuccessful member, and — **only when every member completed
successfully** — the next command `/ptp:plan <first-slice-id>`. The command SHALL NOT invoke or chain
`/ptp:plan` or `/ptp:apply` under any circumstance.

#### Scenario: Report order does not follow completion order

- **WHEN** the members for `XXXX_03_*`, `XXXX_01_*`, and `XXXX_02_*` return in that order
- **THEN** the report lists them as `XXXX_01_*`, `XXXX_02_*`, `XXXX_03_*`

#### Scenario: An unsuccessful member withholds the next command

- **WHEN** one member fails while the others succeed
- **THEN** the report names the failed slice, offers no `/ptp:plan` next command, and does not report
  the overall run as successful

### Requirement: brainstorm-decompose scouts for beat 2 only

`/ptp:brainstorm-decompose` SHALL parse the `scout:on|off` token exactly as `/ptp:plan-multiple` does,
its beat-1 ordering SHALL name that parse in sub-step (1), and it SHALL follow `/ptp:plan-multiple`'s beat-2 scout-map rule by reference: with the gate `on`, one
outer-session scout pre-step runs on beat 2's call and beat 2 carries the map as part (i). No beat-3
`/ptp:brainstorm` member SHALL carry part (i), and a fallback `/ptp:brainstorm` SHALL receive the
stripped token again when one was given. With the gate `off`, every prompt SHALL be byte-identical to
today's.

#### Scenario: Members brainstorm without the map

- **WHEN** `/ptp:brainstorm-decompose scout:on <request>` splits into two slices
- **THEN** beat 2 carries the map, and neither `/ptp:brainstorm` member prompt carries part (i)

#### Scenario: Fallback keeps the token

- **WHEN** beat 2 returns `BRAINSTORM-DECOMPOSE-FALLBACK` for `scout:on <request>`
- **THEN** the single `/ptp:brainstorm` is invoked with `scout:on` appended again
