# Brainstorm — 0050_02_pre-dispatch-body-presence-guard

*Superpowers brainstorm, run in **autonomous mode**: no human was available to answer clarifying
questions, so every question that would have been asked is recorded under **Assumptions** with the answer
taken and the evidence it was taken from. This document is exploratory. The authoritative artifacts are
`proposal.md`, `design.md`, `tasks.md` and `specs/` in this same folder.*

---

## Context

### What happened

A production incident: a composed GitHub issue **body** was written to a temp file by a Python step, a
later Bash step read that file back with `$(cat "$f")`, the file was **not visible** to that step, the
substitution produced the **empty string**, and the empty string was dispatched as the `body` of a content
mutation against a **live issue**. The mutation **succeeded**. The issue's body was wiped.

Every post-dispatch check the contracts define passed, correctly:

- the exit code was `0` (`ptp-github-projects-gh` rule 4 — *only `0` is success*);
- the response parsed as JSON (rule 5);
- the GraphQL response carried **no `errors` list** (§*A GraphQL error list is a failure regardless of
  exit status*).

Nothing was broken from the transport's point of view. ptp asked GitHub to set the body to `""`, and
GitHub did exactly that.

### Why nothing caught it

Reading `skills/ptp-backlog-write/SKILL.md` and `skills/ptp-github-projects-gh/SKILL.md` in full, the
pre-dispatch machinery is dense — and **not one part of it has the composed value as its subject**:

| Existing pre-dispatch machinery | Its subject | Would it have caught an empty composed body? |
|---|---|---|
| the **pre-dispatch snapshot** and every state-derived refusal computed on it (`~691-754`) | the **board's** state | No. The board was fine. |
| the **status-option zero/ambiguous/no-id refusals** (`~484-537`) | the board's `Status` **options** | No. Not a body concern at all. |
| the **pre-write field check** (`~757-783`) | the **board's** value of a checked field vs. the snapshot's | No. It compares two *board* reads; it never looks at what ptp composed. And `description` / `title` / `notes` are in the **written-but-excluded** bucket, so on a body-only edit it may not run at all. |
| the **compose read** and its failure path (`~539-644`) | the **board's** current carrier contents | No. The compose read *succeeded*. It is explicitly **not a check** — "nothing is **compared** against it and it grants no decision". |
| the two **fail-closed route/address leaves** (`~153-166`) | the observed **content type** and the **content node id** | No. Both were present and correct. |
| the **emission obligations 1–5** (`~646-686`) | the body's **encoding** on its way to `gh` | No — and this is the sharp one, below. |
| exit code / JSON parse / GraphQL `errors` (`~1168-1200` of the transport contract) | the **response** | No — they are **post**-dispatch, and the dispatch genuinely succeeded. |

The sharp one is obligations 1–5. An **empty string satisfies all five vacuously**: it is exactly one
argument (1); it is byte-identical to itself (2); it contains no `\r` (3); no expansion was applied to any
of its zero bytes (4); and obligation 5 is scoped — *"where the body is carried by a **delimited**
construct"* — so on a `$(cat "$f")` construction, which is not delimited, obligation 5 does not engage at
all. The one obligation with a *"verified before dispatch"* clause is therefore the one obligation the
incident's construction form put out of scope.

**So the gap is exact and it is a gap of subject, not of rigour:** four contracts' worth of pre-dispatch
checks all interrogate **the board**, and nothing anywhere interrogates **ptp's own composed value**
immediately before it is handed to a mutation.

### Why this is its own slice, and what the sibling slice does

The sibling `0050_01_retire-temp-file-body-admission` removes the **construction form** the incident used
— the temp-file `--body "$(cat "$f")"` admission in `ptp-github-projects-gh` rule 1 / rule 3 / rule 3a and
the corresponding *Rejected: a temp file* passage in `ptp-backlog-write`. That is necessary and it closes
the specific hole.

It is **not sufficient**, and the split exists because of that. Retiring a form removes one way to arrive
at an empty value; it does not add any way to **notice** one. A heredoc capture whose `cat <<'PTP_BODY'`
was never executed, a shell variable clobbered between statements, a compose step that returned early, a
future construction form nobody has thought of yet — each produces the same empty argv element on the same
mutation with the same irreversible result. **This slice adds the check that is indifferent to how the
value went missing.** Belt and braces, deliberately: 0050_01 is the braces, 0050_02 is the belt.

### Why the blast radius justifies a fail-closed guard

The store has **no backup, no history at the ptp layer, and — stated in `ptp-backlog-write` on three
independent grounds — no compensating writes**. Since `0048_03` the write path reaches **live repository
Issues and Pull Requests**, so a bad body write is externally visible, lands in that object's edit
history, notifies its subscribers, and **cannot be withdrawn**. A refusal costs one re-run. A dispatch of
an unverified value costs a wiped record on somebody else's issue.

---

## Goals

1. Add **one** new obligation, in the **one** normative home (`skills/ptp-backlog-write/SKILL.md`
   §*The composed body's emission obligations*), requiring that **immediately before any dispatch carrying
   a composed body or title payload to a `gh` or GraphQL mutation**, the value be verified **present** and
   — where a non-empty value was composed — **non-empty and byte-identical to what was composed**.
2. Make the failure **fail-closed**: a **refusal before dispatch**, never a dispatch of an unverified
   value.
3. State explicitly that an **empty-because-unreadable** value is **never** conflated with an
   **intentionally empty** body — so the guard blocks the accident without blocking the legitimate case.
4. Place the guard among the existing pre-dispatch machinery so that it **contradicts none of it**: not
   the pre-dispatch snapshot rule, not the pre-write field check, not *Why there is no third check*, not
   the compose-read failure path, not the joint title/body dispatch rule, and not the outcome/verdict
   tables.
5. Keep the **by-reference citation** in `ptp-github-projects-gh` rule 3a true after the addition — its
   count and its *no sixth obligation is added* clause both.
6. Record a **verification pass**: confirm no other ptp `gh` call site dispatches a composed value that
   needs the same guard.

## Non-goals

- **Re-litigating which construction forms are admitted.** Settled by `0050_01`. This slice's obligation
  is written so it binds **whatever** forms survive that slice, and names none of them.
- **Any change to the read path, the preflight, or the status-write machinery.** `Status` rides the
  field-value route with an option **id** resolved from the read path's published options; it carries no
  composed prose and the guard does not reach it.
- **Any new outcome, verdict, stage, journal column, check category, or schema field.** The refusal lands
  on the existing `refused` / `uncommitted-partial` verdicts and the existing `not-dispatched` outcome.
- **Post-dispatch verification.** Out of scope on purpose — see *Alternatives*, option D.
- **`skills/ptp-deploy/SKILL.md`'s `gh pr create`.** Examined; excluded with reason — see *Verification
  pass*.

---

## Alternatives considered

### A — Verify **existence** only (the value is bound / the variable is set)

Cheapest, and **it catches nothing**. In the incident the value *was* bound: `$(cat "$f")` on an
unreadable file is a successful substitution producing the empty string. Nothing was unset. A presence-only
guard reports *present* on exactly the input that caused the incident. **Rejected — it fails the one
scenario it exists for.**

### B — Verify existence **+ non-empty**

Catches the incident. Two shortfalls:

- it **over-rejects** an intentionally empty body unless paired with an intent rule (so the intent rule is
  not optional under this option either — it is part of the price of B, not a feature of C);
- it **under-detects truncation**: a partially-flushed file, a half-read stream, or a value clobbered after
  composition can be present and non-empty and still not be the composed value. A truncated body loses the
  metadata fence's closing sentinel, which the read path then cannot parse — a *malformed-body* boundary,
  which is a different and quieter failure than a wipe but still a corrupted record.

**Adopted as the floor, not as the rule.**

### C — Verify existence **+ non-empty + byte-match against what was composed** ← **chosen**

Catches the incident, catches truncation, catches post-composition clobbering, and degenerates into B when
the composed value was itself empty — which is exactly what makes the intentionally-empty case expressible
rather than special-cased.

**The decisive argument is that it costs nothing new.** Obligation 2 *already* requires the dispatched
body to be **byte-identical to the composed value** — which means the operation must already hold the
composed value to be able to satisfy it. Obligation 2 states the requirement and **nothing anywhere
verifies it**. Obligation 6 under option C is therefore not a new retention burden and not really a new
requirement at all: it is **the verification of an obligation the contract already asserts**, plus the
presence question obligation 2 does not ask (an absent value is trivially not byte-identical to a non-empty
composed one, so presence falls out of the same comparison).

Cost, recorded honestly: it forbids a construction form that **streams** the composed body to the transport
without retaining it. No such form is admitted today and none is proposed; obligation 2 already forbids it
in substance.

### D — Post-dispatch read-back verification instead of a pre-dispatch guard

Rejected on two independent grounds, either sufficient:

1. **The damage is done.** The contract has *fail-stop with no compensating writes*, and since `0048_03`
   the object may be a live repository Issue whose edit is irreversible, historied and notified. Detecting
   a wipe after the wipe converts an incident into a *reported* incident.
2. **The post-dispatch layer already exists and already passed.** Exit code, JSON parse and the GraphQL
   `errors` list all returned success in the incident, correctly. Adding a fourth post-dispatch check to a
   layer that was never wrong is answering the wrong question.

### E — Put the rule in the transport contract (`ptp-github-projects-gh`) instead

Rejected. Rule 3a designates `ptp-backlog-write` §*The composed body's emission obligations* as the
obligations' **one normative home** and says in terms that *"a second statement of them would be a second
home, and two homes eventually disagree about what they are and how many there are."* It also states that
**no sixth obligation is added** *for either route* — a **per-route** prohibition. Adding the obligation in
the home satisfies both: the count changes, the *no per-route addition* rule stays literally true because
the new obligation binds **both** routes identically, exactly as 1–5 do.

### F — A stricter guard: also require the value to round-trip through a read-back before dispatch

Rejected as YAGNI and as a contradiction. It would be a **board** read, which puts the guard back in the
category *Why there is no third check* forecloses, and it would add a round trip to every dispatch to
detect a class of failure (the value changing between the guard and the dispatch) that the contract already
declines to chase — *the check is not a lock* applies here verbatim.

---

## Design

### The obligation itself

Added as **obligation 6** to the existing list, keeping obligations 1–5 verbatim and unrenumbered:

> 6. **the composed value SHALL be verified, immediately before the dispatch that carries it, to be the
>    value that was composed** — **present** (rather than absent, unbound, or unreadable) and, where a
>    **non-empty** value was composed, **non-empty and byte-identical to what was composed**. A value that
>    cannot be so verified SHALL cause a **refusal before dispatch** rather than a dispatch of the
>    unverified value; and **a value that is empty because it could not be read SHALL NEVER be treated as
>    an intentionally empty one.**

Then four supporting paragraphs, each answering an objection a careful reader of this file will raise.

**(i) What obligation 6 adds that 1–5 did not — the subject.** Obligations 1–4 govern how a value that
**exists** is **encoded** on its way to `gh`; obligation 5 governs one construction form's **delimiter**.
None of them asks whether the value is **there**. An empty string satisfies 1–4 vacuously and puts itself
outside 5's *where the body is carried by a delimited construct* scope. Obligation 6 is the only obligation
whose subject is the value's **existence and integrity** rather than its **encoding**, and it is
**construction-form-independent** by design: it binds whatever form composed the value, including forms
this contract has not admitted and forms a later change may admit.

**(ii) It binds the title carrier too, on every route.** *One dispatch carries both the item's content
title carrier and the item body carrier, on every content type.* A guard that covered only the body would
leave the **other** carrier of the **same** dispatch unguarded, and an empty title blanks a live issue's
title exactly as an empty body blanks its body. So the guard's subject is **every composed carrier value
the dispatch carries**. The section keeps its name — rule 3a cites it by that name — and the extension is
stated in the prose rather than by renaming.

**(iii) Emptiness is admissible only when it was composed; an empty value is never self-certifying.** The
operation must hold, **from the composition step**, the fact that the value it composed was empty. Given
that fact, the empty value is dispatched normally. **Absent** that fact, an empty value at dispatch is an
**unverifiable** value and refuses. This is the whole of the never-conflate rule, and it is what keeps the
guard from being a blanket *no empty bodies* prohibition — which would be wrong, an entry with no
description, no notes and an empty metadata block being a legitimate state.

Two consequences worth stating so neither is discovered the hard way:

- **The mandatory `runBaseline` clear is untouched.** That clear is a **block key emitted with its empty
  value inside the composed body** — the body itself is not empty, and the guard's subject is the carrier
  value, not any constituent of it. No settling edit and no `/ptp:backlog-continue` resume write is
  affected.
- **An empty composed title always refuses**, on every route including the edit routes, because
  `ptp-backlog`'s schema makes `title` non-empty, so *"a non-empty value was composed"* is unconditionally
  true for the title carrier and the byte-match limb always applies. This **strengthens** — and does not
  contradict — the existing note that `gh`'s own `--title` requirement on `item-create` *"adds no new
  refusal"*: that note is about the **creation** path and about the **composition rule upstream**; the
  guard is a different check at a different moment on **all** routes, and it is the first thing that would
  notice an **edit** composing an empty title, which `item-create`'s flag requirement cannot reach.

**(iv) Where it sits, and why it contradicts nothing.** Four pre-dispatch things now exist, with **four
different subjects**, evaluated in this order and never merged:

| # | Pre-dispatch step | Subject | Verdict it can produce |
|---|---|---|---|
| 1 | the **pre-dispatch snapshot** + every state-derived refusal computed on it | the **board's** state | `refused` before W1 |
| 2 | the **pre-write field check** (two categories, no third) | the **board's** value of a checked field vs. the snapshot's | halt → `refused` / `uncommitted-partial` |
| 3 | the **compose read** (not a check; three purposes) | the **board's** current carrier contents | its **failure path** halts |
| 4 | **obligation 6's presence guard** ← new | **ptp's own composed value** | refusal before dispatch |

- **It is strictly last**, and necessarily so: the composed value does not exist until the compose read has
  produced the carried-through constituents it is composed from. So the guard cannot be hoisted above
  step 3, and there is no ordering to negotiate.
- **It reads no board state and adds no round trip.** It compares ptp's composed value against itself.
  Explicitly: it is **not** a third check in the sense *Why there is no third check* forecloses — that
  claim is about **which board fields are compared** to decide a halt, and its four-bucket table (checked
  collections / the commit field / written-but-excluded / never-written) is **unchanged**. No field becomes
  checked, and `title`, `description` and `notes` stay in the written-but-excluded bucket for the reason
  recorded there.
- **It does not weaken the snapshot rule.** Every *decision* still binds to the snapshot; the guard makes
  no decision about board state and consults none.
- **It does not duplicate the compose-read failure path.** Where the compose read **could not be
  completed**, that path already halted and reported, and the guard is never reached — so the same fact is
  reported **once**. Where the compose read **succeeded** and the composed value nevertheless did not
  arrive intact, the compose-read path is silent by construction and the guard is the only thing that
  speaks. The two are **disjoint by trigger**, in the same style as the snapshot's two failure modes.
- **It is not a lock either.** The one-round-trip residual is unchanged in kind; the guard narrows the
  window between *value composed* and *value dispatched* to nothing, but claims nothing about the board.

**(v) Outcome and reporting, entirely on existing machinery.** A guard refusal is a **pre-dispatch halt**
and takes the pre-dispatch halt rules verbatim: nothing is sent, so **every non-`skipped-identical` row of
that dispatch — both carriers' rows — is `not-dispatched`** (the backwards-halt rule, at **dispatch**
granularity as every such rule in this file is), and the verdict is **`refused`** where nothing had been
dispatched and **`uncommitted-partial`** otherwise. The report names **the carrier whose composed value
could not be verified** and states **which limb failed** — absent, empty where non-empty was composed, or
differing from the composed value — and reports it as a **composition defect**, never as a board problem,
never as a configuration problem, and **never as a difference**, no board value having been observed to
differ. **No new outcome, verdict, stage or journal column is added**, exactly as the two fail-closed
route/address leaves add none.

### The by-reference citation update in `ptp-github-projects-gh`

Two edits in rule 3a, both mechanical-looking and one of them not:

1. **The count.** *"The composed body's **five** emission obligations bind **identically** …"* → **six**.
   The *"and **no sixth obligation is added** for either route"* clause is **kept and re-anchored**: what
   it prohibits is a **per-route** addition, and obligation 6 is added **in the home**, binding both routes
   identically. The clause is reworded only enough to make that unambiguous — e.g. *"and no obligation is
   added for either route beyond the six the home states"* — so a reader cannot take *"no sixth"* as
   contradicted by the home now having a sixth.
2. **The subject on the passthrough — the one substantive edit.** Rule 3a today says *"the whole
   `name=value` field argument is the **one argument** those obligations govern, so each of them has an
   unambiguous subject on this route."* That formulation is correct for obligations 1–4, whose subject
   **is** the argv encoding. It is **wrong for obligation 6**, and wrong in the worst possible direction:
   the argument `body=` is **present and non-empty** as an argv element, so a literal reading of rule 3a
   would have the guard **pass on exactly the incident's input**. So rule 3a gains one sentence:

   > **Where an obligation's subject is the composed *value* rather than its argv encoding, its subject on
   > this route is the **value portion after the first `=`**, never the whole `name=value` element** — an
   > argument spelled `body=` is a present, non-empty **argument** carrying an **absent** value, and
   > reading the obligation over the element rather than the value would satisfy it on precisely the input
   > it exists to reject.

   This reuses rule 3a's own existing *"a `name=value` argument's value is everything after the first
   `=`"* application, so it is a **third application of an existing rule** rather than a new obligation —
   which is what rule 3a's own framing requires of anything added there.

### The spec deltas

**`specs/backlog/spec.md` — `MODIFIED` on *A composed multi-line body reaches the transport as one intact
argument*.** `MODIFIED` rather than `ADDED`: the guard is a new obligation **inside** the obligation set
that requirement already carries, and the archived deltas in this repo (`0048_03`, `0046_01`, `0045_01`)
consistently use `MODIFIED` with the full requirement restated when they extend a requirement's obligation
set, reserving `ADDED` for a genuinely new subject. Splitting the guard into its own requirement would put
the sixth obligation in a different requirement from the five it binds with, which is the same *second
home* failure rule 3a warns about, one layer up. Two scenarios are added:

- a refusal when the composed value cannot be verified present/non-empty/intact before dispatch;
- a **legitimately** empty body dispatched, because that emptiness was what the operation composed.

**`specs/github-projects-gh/spec.md` — `ADDED`: *An obligation whose subject is the composed value binds
the value and not the whole argument*.** That a delta is needed here at all is worth recording, because the
obvious answer is *no*: the requirement *Every transport call obeys one shell-invocation contract* carries
**no count** (*"The composed body's emission obligations SHALL bind identically … and no additional
obligation SHALL be added for either route"*), so the count-staleness that forces the SKILL.md edit does
**not** reach the spec. What does reach it is that requirement's **subject** clause — *"the whole variable
argument is the one argument the obligations govern"* — which is the spec-level statement of exactly the
sentence that would let `body=` pass the guard. Leaving it unqualified would leave the specification
asserting the reading the skill has to forbid.

**`ADDED` rather than `MODIFIED`, deliberately, and for a reason edit 3 does not share.** The subject is
genuinely new — *which part of an argv element an obligation's subject resolves to* is a mapping rule, not
one of that requirement's construction / exit-code / parsing / error-surface concerns. And, decisively, the
shell-invocation requirement is ~70 lines and the sibling slice `0050_01` is **concurrently modifying it**
(the temp-file exception sentence lives inside it). **A `MODIFIED` restatement silently reverts everything
it omits**, so two concurrent restatements of one long requirement is a real hazard with a silent failure
mode; an `ADDED` requirement touches none of that text and cannot revert any of it. The new requirement is
worded to **qualify** the existing clause explicitly, so both stand together after either archive order.
Two scenarios are added: an empty value on the passthrough refused rather than admitted by its non-empty
`name=` prefix, and the obligation count changing without a per-route obligation being added.

---

## Verification pass — is any other `gh` call site exposed?

Performed over `skills/`, `commands/` and `openspec/specs/` (archived change folders excluded as frozen).

| Call site | Dispatches a composed value? | Needs the guard? |
|---|---|---|
| `ptp-backlog-write` W1 `gh project item-create --title --body` | **Yes** | **Covered** — the guard binds both carriers of the dispatch. |
| `ptp-backlog-write` W2 draft route `gh project item-edit --title --body` | **Yes** | **Covered.** |
| `ptp-backlog-write` W2 content-mutation route `updateIssue` / `updatePullRequest` via `gh api graphql` | **Yes** | **Covered**, and this is the route the incident used. |
| `ptp-backlog-write` W3 `gh project item-edit --field-id --single-select-option-id` | **No** | Carries a resolved **option id**, not composed prose. It has its own fail-closed leaf for a missing id. Untouched. |
| `ptp-github-projects-gh` preflight — `gh --version`, `gh auth status`, `gh project view` | No | Read-only, no payload. |
| read path (`0047_06`) — `gh project field-list`, `gh project item-list` | No | Reads. |
| archive reachability — `gh api graphql` | No | A **query**. |
| `skills/ptp-backlog/SKILL.md:695` — `gh api graphql` | No | Explicitly *one `gh api graphql` **QUERY***. |
| `commands/backlog-add.md:122` | No | A **reference** to W1, not a call site of its own. |

**The closure argument, not merely the enumeration.** `ptp-github-projects-gh` rule 7's **closed
prohibited-verb list** bars every mutating `gh project` verb outside the write path, and rule 8 confines
`gh api graphql` to a **query** everywhere except the write path, where only the two enumerated content
mutations are admitted. So **every** call that can dispatch a composed value into a mutation is, by
construction, inside `ptp-backlog-write` — which is where the guard is being added. The table above
enumerates them; the closed list is what makes the enumeration **complete** rather than merely current.

**One call site outside the backlog transport, examined and excluded:**
`skills/ptp-deploy/SKILL.md:130` — `gh pr create … with the derived title and a body that links the
openspec change(s)`. It is genuinely a `gh` call dispatching a composed body. It is **out of scope** on
three grounds, each independent: it is governed by a **different contract** (`ptp-deploy`, not the backlog
transport, so rule 7's list never bound it); it **creates a new object** rather than overwriting a live
record, so an empty body destroys nothing; and a PR body is **cosmetic and freely editable afterwards**,
where a backlog entry body is the **store**. Recorded here so a later reader knows it was considered and
why it was left alone, rather than assuming it was missed. Extending a presence guard to `ptp-deploy` is a
reasonable **future** change and is deliberately not made here.

---

## Risks & edge cases

1. **The count citation goes stale in a place nobody edits.** Three live citations exist
   (`ptp-backlog-write` "Five obligations, and all five bind together" and "obligations 1–5 still bind";
   `ptp-github-projects-gh` "the composed body's **five** emission obligations"). All three must move
   together or the by-reference design fails in exactly the way it was built to prevent. Archived-change
   copies under `openspec/changes/archive/` are **frozen history and must not be edited**. *Mitigation:* a
   dedicated task with a `grep` verification over live files only.
2. **The `name=value` subject trap.** Highest-severity risk in the whole slice, because it is silent:
   getting the guard right in the home and leaving rule 3a's *whole element is the one argument* sentence
   unqualified would ship a guard that **passes the incident**. *Mitigation:* its own task, its own success
   criterion, and its own spec scenario.
3. **Reading the guard as a board check.** A later reader could take *"verified present"* for a read-back
   and add a round trip, or worse, take it for a **third** check and destabilize the four-bucket
   completeness claim. *Mitigation:* explicit *reads no board state, adds no round trip, changes no bucket*
   sentence adjacent to the obligation.
4. **Reading the guard as forbidding empty bodies.** Would break the `runBaseline` clear in the reader's
   mind even though it does not break it in fact. *Mitigation:* the clear is named explicitly as unaffected,
   with the reason (an empty **block key value** inside a non-empty **body**).
5. **Overlap with the concurrently-planned sibling `0050_01`.** Both slices edit
   `skills/ptp-github-projects-gh/SKILL.md` rule 3a and `skills/ptp-backlog-write/SKILL.md`'s emission
   section. The edits are on **different sentences** — 0050_01 on the admitted **forms** (rule 1's
   two-forms paragraph, rule 3's bullet, rule 3a's carry-over paragraph, and the *Rejected: a temp file*
   passage), 0050_02 on the **obligation list**, the **count**, and the **subject** sentence — so they
   compose. *Mitigation:* the tasks (a) forbid line-number-based edits and require re-reading the live
   file, (b) require obligation 6 to name **no** construction form so it is form-agnostic whatever 0050_01
   leaves standing, and (c) add a final cross-slice consistency read.
6. **Obligation 5 versus obligation 6 could be read as overlapping.** 5's *absence-of-delimiter* check and
   6's *presence-of-value* check both say "verified before dispatch". They are disjoint: 5 asks whether the
   **body contains** the delimiter, 6 asks whether the **value is the composed one**, and 5 is scoped to
   delimited constructs while 6 is scoped to none. *Mitigation:* one sentence saying so.
7. **A prose-only repository has no test to run.** Verification is `grep`/read assertions plus
   `openspec validate --strict` plus a structured manual read-through. *Mitigation:* the read-through is a
   **named task with an enumerated checklist**, not an instruction to "check it looks right", and it
   includes replaying the incident scenario against the amended text.

---

## Success criteria

1. `skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations* states a **sixth**
   obligation carrying: verify-immediately-before-dispatch, present, non-empty-where-non-empty-was-composed,
   byte-identical-to-composed, **refusal before dispatch**, and **never conflate empty-because-unreadable
   with intentionally empty**. Obligations 1–5 are **unchanged in wording and numbering**.
2. The obligation is **construction-form-agnostic** — it names no heredoc, no temp file, no substitution —
   and binds the **title** carrier as well as the body, on **all** routes.
3. The section states the guard's placement against the pre-dispatch snapshot, the pre-write field check,
   *Why there is no third check*, and the compose-read failure path, asserting non-contradiction with each
   and disjointness-by-trigger with the last.
4. **No** new outcome, verdict, stage, journal column, check category, carrier or schema field appears
   anywhere in the change.
5. All **three** live count citations read **six** / **1–6**; no archived file is edited.
6. `ptp-github-projects-gh` rule 3a states that an obligation whose subject is the composed **value** takes
   the **value portion after the first `=`** as its subject on the passthrough, and its *no per-route
   addition* clause remains true and unambiguous.
7. `specs/backlog/spec.md` carries the `MODIFIED` requirement plus both new scenarios; the
   intentionally-empty scenario shows a dispatch **proceeding**.
8. `specs/github-projects-gh/spec.md` carries the `ADDED` requirement with the value-subject clause and its
   scenarios.
9. `npx -y openspec validate 0050_02_pre-dispatch-body-presence-guard --strict` passes.
10. A read-through replaying the incident against the amended text shows a **refusal before dispatch**:
    the composed body was non-empty, the value at dispatch is empty, the byte-match and non-empty limbs
    both fail, nothing is sent, both carriers' rows are `not-dispatched`, and the verdict is `refused`.
11. The verification pass is recorded in `proposal.md`, including the `ptp-deploy` exclusion and its
    reason.

---

## Assumptions

Recorded in place of the clarifying questions an interactive brainstorm would have asked. Each names the
answer taken and the evidence for it.

1. **The guard belongs in the write path's obligation list, not in a new section or a new skill.** Taken
   from rule 3a's explicit *one normative home* designation and its stated reason. Had the answer been
   *a new section*, rule 3a's citation would need re-pointing, which nothing asks for.
2. **The section keeps its name** (*The composed body's emission obligations*) even though obligation 6
   binds the title too. Taken because rule 3a cites the section **by name**; renaming would break a live
   by-reference citation to fix a cosmetic mismatch, and the sibling slice is editing the same rule
   concurrently.
3. **`MODIFIED` is the right delta verb for the backlog capability.** Taken from this repo's archived
   deltas, which use `MODIFIED` with a full restatement when extending an existing requirement's obligation
   set.
4. **The `github-projects-gh` delta is warranted despite the spec carrying no count.** Taken on the
   `name=value` subject argument alone. Had that argument not existed, the honest answer would have been
   *no delta needed*, and the slice would have shipped one spec file. Its verb is `ADDED` rather than
   `MODIFIED` on the collision-avoidance ground above — a human might have preferred a `MODIFIED`
   restatement for locality; that was rejected because a restatement silently reverts what it omits and the
   sibling slice is editing the same requirement concurrently.
5. **Byte-match, not hash or length.** Taken because obligation 2 is already stated as **byte-identical**;
   any weaker comparison in obligation 6 would verify less than obligation 1–5 already require and would
   introduce a second, weaker notion of *the same body*.
6. **The guard does not extend to `ptp-deploy`.** Taken on the three grounds in *Verification pass*. A
   human might have chosen to widen it; widening was not chosen because it would put a backlog-transport
   obligation into a contract that does not cite it, which is the second-home failure again.
7. **"Where a composed value was expected to be non-empty" is decided from the composition, not from the
   schema alone.** Taken because the body has no schema-level non-empty requirement while the title does;
   deciding from the composition covers both and needs no per-field table. The title's schema non-emptiness
   is then stated as a **consequence**, not as the rule.
8. **No implementation of the guard is prescribed.** The repository ships prose contracts and no executable
   gate; obligation 6 states an obligation the same way obligations 1–5 do, and the realization is the
   transport's, exactly as the existing *"The realization is the transport's, not this contract's"*
   paragraph already provides for.
