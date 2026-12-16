# 0050_02_pre-dispatch-body-presence-guard

## Why

A composed GitHub issue **body** was dispatched as the **empty string** and a live issue's body was wiped.
The mutation succeeded; every check the contracts define passed, correctly. The exit code was `0`, the
response parsed as JSON, and the GraphQL response carried no `errors` list — because ptp had genuinely
asked GitHub to set the body to `""`, and GitHub genuinely did.

Reading `skills/ptp-backlog-write/SKILL.md` and `skills/ptp-github-projects-gh/SKILL.md` in full, the
pre-dispatch machinery is dense and **every part of it has the board as its subject**: the pre-dispatch
snapshot, the status-option refusals, the pre-write field check, the compose read and its failure path, and
the two fail-closed route/address leaves. **Nothing anywhere interrogates ptp's own composed value.**

The emission obligations look like the place that would, and they are the sharp edge of the gap. **An
empty string satisfies obligations 1–4 vacuously** — it is exactly one argument, it is byte-identical to
itself, it contains no `\r`, and no expansion was applied to any of its zero bytes — and it falls outside
obligation 5, which is scoped to a body *carried by a delimited construct*. The one obligation carrying a
*"verified before dispatch"* clause is therefore the one obligation the incident's construction form put
out of scope.

The store has **no backup, no history at the ptp layer, and — on three independent grounds — no
compensating writes**, and since `0048_03` the write path reaches **live repository Issues and Pull
Requests**, where an edit is externally visible, historied, notified, and irreversible. A refusal costs one
re-run. A dispatch of an unverified value costs a wiped record on somebody else's issue.

## What Changes

- **`skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations* gains a sixth
  obligation.** Immediately before the dispatch that carries it, a composed value must be verified to be
  **the value that was composed** — present, and **byte-identical to it**, which where a non-empty value
  was composed makes it non-empty too. The byte match is **unconditional**. Failure is a **refusal before
  dispatch**, never a dispatch of the unverified value.
- **An empty-because-unreadable value is never conflated with an intentionally empty one.** Emptiness is
  admissible **only when it was composed**; an empty value is never self-certifying. A legitimately empty
  body still dispatches.
- **The guard binds the title carrier too, on every route** — one dispatch carries both carriers, and an
  empty title blanks a live issue's title exactly as an empty body blanks its body.
- **A new `#### Obligation 6 — the presence guard, and where it sits` subsection** places the guard against
  the pre-dispatch snapshot rule, the pre-write field check, *Why there is no third check*, and the
  compose-read failure path, asserting non-contradiction with each and disjointness-by-trigger with the
  last.
- **`skills/ptp-github-projects-gh/SKILL.md` rule 3a's citation is corrected**: *five* → *six*, and *no
  sixth obligation is added* is restated as the **per-route** prohibition it has always been, which the
  home gaining a sixth obligation does not touch.
- **Rule 3a gains the passthrough value-subject rule** — the one substantive edit in that file. Its
  existing *"the whole `name=value` field argument is the one argument those obligations govern"* is right
  for the obligations whose subject is the argv encoding and **wrong** for obligation 6: `body=` is a
  present, non-empty **argument** whose **value is empty** — *empty*, not *absent*, the two being
  distinguished wherever a failed limb is named — so an unqualified reading would satisfy the guard on
  precisely the input it exists to reject.
- **Two spec deltas**: `backlog` (`MODIFIED`, the guard inside the obligation set it belongs to, plus three
  new scenarios) and `github-projects-gh` (`ADDED`, the value-subject rule as a distinct subject).
- **No new outcome, verdict, stage, carrier, journal column, check category or schema field**, anywhere.

## Context

*Part of splitting the temp-file-body-empty-write-guard fix into slices
`0050_01_retire-temp-file-body-admission`, `0050_02_pre-dispatch-body-presence-guard`. This slice depends
on `0050_01_retire-temp-file-body-admission`.*

**Why the split, and why this half is not redundant.** `0050_01` retires the **construction form** the
incident used — the temp-file `--body "$(cat "$f")"` admission. That is necessary and it closes the
specific hole. It is **not sufficient**: retiring a form removes one way to arrive at an empty value; it
adds no way to **notice** one. A heredoc capture whose `cat <<'PTP_BODY'` never executed, a variable
clobbered between statements, a compose step that returned early, or a construction form nobody has thought
of yet each produce the same empty argv element on the same mutation with the same irreversible result.
This slice adds the check that is **indifferent to how the value went missing**. `0050_01` is the braces;
`0050_02` is the belt.

**Concurrency note.** The two slices were planned concurrently and both edit
`skills/ptp-github-projects-gh/SKILL.md` rule 3a and `skills/ptp-backlog-write/SKILL.md`'s emission
section. They act on **different sentences** — `0050_01` on the admitted **forms**, `0050_02` on the
**obligation list**, the **count** and the **subject** — so they compose. `tasks.md` forbids line-number
anchoring, requires obligation 6 to name no construction form, and ends in a cross-slice consistency read.

## Goals

1. One new obligation, in the **one** normative home, requiring verification of a composed body/title value
   immediately before it is dispatched to a `gh` or GraphQL mutation.
2. **Fail-closed**: a refusal before dispatch, never a dispatch of an unverified value.
3. An explicit rule that an empty-because-unreadable value is never an intentionally empty one — so the
   guard blocks the accident without blocking the legitimate case.
4. Placement that contradicts **none** of the existing pre-dispatch machinery.
5. The transport contract's by-reference citation stays true — its count and its no-per-route-addition rule
   both.
6. A recorded verification pass over every other ptp `gh` call site.

## Non-goals

- **Re-litigating which construction forms are admitted.** Settled by `0050_01`. Obligation 6 names none.
- **Any change to the read path, the preflight, or the status-write machinery.** `Status` rides the
  field-value route with a resolved option **id** and carries no composed prose.
- **Any new outcome, verdict, stage, journal column, check category, carrier or schema field.**
- **Post-dispatch verification** — see *Alternatives*, option D.
- **Extending the guard to `skills/ptp-deploy/SKILL.md`'s `gh pr create`** — examined, excluded with
  reason under *Impact*.
- **Any executable gate.** This repository ships prose contracts; obligation 6 states an obligation exactly
  as obligations 1–5 do, and its realization is the transport's.

## Alternatives considered

**A — Verify existence only (the value is bound).** Cheapest, and **it catches nothing.** In the incident
the value *was* bound: `$(cat "$f")` on an unreadable file is a successful substitution producing the empty
string. A presence-only guard reports *present* on exactly the input that caused the incident. **Rejected —
it fails the one scenario it exists for.**

**B — Verify existence + non-empty.** Catches the incident. Two shortfalls: it **over-rejects** an
intentionally empty body unless paired with an intent rule — so the intent rule is part of B's price, not a
feature of C — and it **under-detects truncation**, a partially-flushed file or a clobbered value being
present and non-empty and still not the composed value. A truncated body loses the metadata fence's closing
sentinel, which the read then cannot parse: a quieter failure than a wipe, but still a corrupted record.
**Adopted as the floor, not as the rule.**

**C — Verify existence + non-empty + byte-match against what was composed. ← chosen.** Catches the
incident, catches truncation, catches post-composition clobbering, and **collapses to a byte-match against
the empty string when the composed value was itself empty** — the non-empty limb being the one limb that
does not apply there, and the byte-match limb still applying, so an empty composed value clobbered to
non-empty text still refuses. That is what makes the intentionally-empty case expressible rather than
special-cased. **The byte-match limb is unconditional**; conditioning it on *a non-empty value was
composed* would guard a composed-empty value with presence alone, which is the clobbering case this
alternative is chosen to catch. **The decisive argument is that it costs nothing new**: obligation 2 *already* requires the
dispatched body to be byte-identical to the composed value, so the operation must already hold that value —
obligation 2 states the requirement and **nothing anywhere checks it**. Obligation 6 is that check plus the
presence question obligation 2 does not ask. Cost, recorded: it forbids a construction form that *streams*
the composed body without retaining it. No such form is admitted, and obligation 2 already forbids it in
substance.

**D — Post-dispatch read-back verification instead.** Rejected on two independent grounds, either
sufficient. **The damage is done** — fail-stop with no compensating writes, against an object whose edit is
irreversible, historied and notified; detecting a wipe after the wipe converts an incident into a
*reported* incident. And **the post-dispatch layer already exists and already passed** — exit code, JSON
parse and the GraphQL `errors` list all returned success, correctly. Adding a fourth check to a layer that
was never wrong answers the wrong question.

**E — Put the rule in the transport contract instead.** Rejected. Rule 3a designates the write path's
section as the obligations' **one normative home** and says in terms that *"a second statement of them
would be a second home, and two homes eventually disagree about what they are and how many there are."* It
also forbids adding an obligation **per route**. Adding it in the home satisfies both: the count changes,
and the per-route rule stays literally true because obligation 6 binds both routes identically.

**F — Also require a read-back round trip before dispatch.** Rejected as YAGNI and as a contradiction: it
would be a **board** read, putting the guard in the category *Why there is no third check* forecloses, and
it would chase a class of failure the contract already declines to chase — *the check is not a lock*
applies verbatim.

## Design

The obligation, its exact wording, its supporting subsection, and both citation edits are in `design.md`,
which `tasks.md` transcribes. The shape, in brief:

**Obligation 6 adds a SUBJECT, not more rigour.** Obligations 1–4 govern how a value that **exists** is
**encoded**; obligation 5 governs one construction form's **delimiter**. None asks whether the value is
there. Obligation 6 is the only obligation whose subject is the value's **existence and integrity**, and it
is **construction-form-agnostic** by design — a contract that enumerated safe forms would have to be
re-opened for every new one.

**Four pre-dispatch steps now exist, with four different subjects, never merged**: the pre-dispatch
snapshot (the board's state), the pre-write field check (a checked field's board value against the
snapshot's), the compose read (the board's current carrier contents, explicitly not a check), and
**obligation 6's guard (ptp's own composed value)**. The guard is **strictly last** and necessarily so —
the composed value does not exist until the compose read has produced the constituents it is composed from
— so no rule above it moves and there is no ordering to negotiate.

**It reads no board state and adds no round trip**, so it is **not** a third check in the sense *Why there
is no third check* forecloses: that claim is about which **board fields are compared** to decide a halt,
and its four-bucket table is unchanged. It does not weaken the snapshot rule, it is not a lock, and it is
**disjoint by trigger** from the compose read's failure path — an incompletable compose read halts there
and is reported once, while a compose read that succeeded and a value that nevertheless did not arrive
intact is the guard's case alone.

**A guard refusal is an ordinary pre-dispatch halt.** Nothing sent, so every non-`skipped-identical` row of
that dispatch — both carriers' — is `not-dispatched`; verdict `refused` where nothing had been dispatched
and `uncommitted-partial` otherwise; the report names the **carrier** and **which limb failed** and calls
it a **composition defect**, never a difference. Exactly the shape the two fail-closed route/address leaves
already use, and adding no machinery.

## Risks & edge cases

1. **The `name=value` subject trap — the highest-severity risk, because it is silent.** Getting the guard
   right in the home and leaving rule 3a's *whole element is the one argument* sentence unqualified would
   ship a guard that **passes the incident**: `body=` is a present, non-empty argument. Mitigated by its
   own task, its own success criterion, its own spec requirement, and a dedicated incident-replay step.
2. **The count citation going stale.** Three live citations must move together or the by-reference design
   fails in exactly the way it was built to prevent. Mitigated by a `grep` task scoped to live files;
   archived copies stay stale by design.
3. **Reading the guard as a board check.** A later reader could take *verified present* for a read-back and
   add a round trip, or worse take it for a **third** check and destabilize the four-bucket completeness
   claim. Mitigated by an explicit *reads no board state, adds no round trip, changes no bucket* sentence
   adjacent to the obligation.
4. **Reading the guard as forbidding empty bodies.** Would break the mandatory `runBaseline` clear in the
   reader's mind though not in fact. Mitigated by naming the clear explicitly as unaffected, with the
   reason: an empty **block key value** inside a **non-empty body**, the guard's subject being the carrier
   value and never a constituent of it.
5. **Sibling-slice collision.** Both slices edit both files. Mitigated by sentence-anchored edits, a
   form-agnostic obligation, an `ADDED` (not `MODIFIED`) delta on the requirement `0050_01` will modify,
   an explicit re-base step if `0050_01` archived first, and a cross-slice consistency read.
6. **Obligations 5 and 6 read as overlapping**, both saying *verified before dispatch*. They are disjoint:
   5 asks whether the **body contains** a chosen delimiter and is scoped to delimited constructs; 6 asks
   whether the **value is the composed one** and is scoped to none. One sentence says so.
7. **No test framework.** Verification is `grep`/read assertions plus `openspec validate --strict` plus a
   structured read-through. Mitigated by making the read-through a **named task with an enumerated
   seven-point checklist** that replays the incident, rather than an instruction to check it looks right.

## Impact

**Files modified**

- `skills/ptp-backlog-write/SKILL.md` — obligation 6 and its supporting subsection; the `1–5` → `1–6`
  citation in the realization paragraph.
- `skills/ptp-github-projects-gh/SKILL.md` — rule 3a's count, its no-per-route-addition clause, and the
  passthrough value-subject rule.

**Spec deltas**

- `specs/backlog/spec.md` — `MODIFIED` on *A composed multi-line body reaches the transport as one intact
  argument*. `MODIFIED` because the guard is a new obligation **inside** an obligation set that requirement
  already carries, and this repo's archived deltas (`0048_03`, `0046_01`, `0045_01`) use `MODIFIED` with a
  full restatement for exactly that. Splitting it out would put the sixth obligation in a different
  requirement from the five it binds with — the *second home* failure, one layer up.
- `specs/github-projects-gh/spec.md` — `ADDED` on *An obligation whose subject is the composed value binds
  the value and not the whole argument*. `ADDED` deliberately: the value-subject mapping is a genuinely
  distinct subject, and the alternative — a `MODIFIED` restatement of the 70-line shell-invocation
  requirement that `0050_01` is concurrently modifying — would risk silently reverting the sibling's edit,
  a `MODIFIED` restatement reverting anything it omits.

**Not modified:** the read path, the preflight, the status-write machinery, `commands/*`, `README.md`, and
every `openspec/changes/archive/` folder.

**Verification pass over `gh` call sites.** Performed over `skills/`, `commands/` and `openspec/specs/`:

| Call site | Composed value? | Disposition |
|---|---|---|
| `ptp-backlog-write` W1 `item-create --title --body` | Yes | **Covered** — the guard binds both carriers |
| `ptp-backlog-write` W2 draft `item-edit --title --body` | Yes | **Covered** |
| `ptp-backlog-write` W2 `updateIssue` / `updatePullRequest` | Yes | **Covered** — the incident's route |
| `ptp-backlog-write` W3 `item-edit --field-id …` | No | A resolved option **id**, not composed prose |
| preflight (`gh --version`, `gh auth status`, `gh project view`) | No | No payload |
| read path (`field-list`, `item-list`), archive reachability | No | Reads / a query |
| `skills/ptp-backlog/SKILL.md:695` | No | Explicitly *one `gh api graphql` **QUERY*** |
| `commands/backlog-add.md:122` | No | A reference to W1, not a call site |

**The closure argument, not merely the enumeration:** rule 7's **closed prohibited-verb list** bars every
mutating `gh project` verb outside the write path, and rule 8 confines `gh api graphql` to a **query**
everywhere except the write path, where only the two enumerated content mutations are admitted. So every
call that can dispatch a composed value into a mutation is, **by construction**, inside `ptp-backlog-write`
— which is where the guard lands. The closed list is what makes the table **complete** rather than merely
current.

**One call site outside the backlog transport, examined and excluded.** `skills/ptp-deploy/SKILL.md:130` —
`gh pr create … with the derived title and a body that links the openspec change(s)`. Genuinely a `gh` call
dispatching a composed body. Excluded on three independent grounds: it is governed by a **different
contract**, so rule 7's list never bound it; it **creates a new object** rather than overwriting a live
record, so an empty body destroys nothing; and a PR body is **cosmetic and freely editable afterwards**,
where a backlog entry body **is the store**. Recorded so a later reader knows it was considered. Extending
a presence guard to `ptp-deploy` is a reasonable **future** change and is deliberately not made here.

## Success criteria

1. §*The composed body's emission obligations* states a **sixth** obligation carrying:
   verify-immediately-before-dispatch, present, **byte-identical-to-composed unconditionally**,
   non-empty-where-non-empty-was-composed **as a consequence of that byte match rather than as a
   condition on it**, **refusal before dispatch**, and **never conflate empty-because-unreadable with
   intentionally empty**. Obligations 1–5 are unchanged in wording and numbering.
2. The obligation is **construction-form-agnostic** — naming no heredoc, file, substitution or shell — and
   binds the **title** carrier as well as the body, on **all** routes.
3. The section states the guard's placement against the pre-dispatch snapshot, the pre-write field check,
   *Why there is no third check*, and the compose-read failure path, asserting non-contradiction with each
   and disjointness-by-trigger with the last.
4. **No** new outcome, verdict, stage, journal column, check category, carrier or schema field appears
   anywhere in the change.
5. All **three** live count citations read **six** / **1–6** — the obligation-list header, the realization
   paragraph's *while obligations 1–6 still bind* clause, and rule 3a's heading paragraph. The realization
   paragraph's **other** occurrence of the digits, *the form that satisfies **1–5** is a single-quoted
   heredoc…*, **stays `1–5`** and is not one of the three: a construction form cannot satisfy a
   verification performed at dispatch. No archived file is edited.
6. Rule 3a states that an obligation whose subject is the composed **value** takes the **value portion
   after the first `=`** as its subject on the passthrough, and its no-per-route-addition clause remains
   true and unambiguous.
7. `specs/backlog/spec.md` carries the `MODIFIED` requirement plus its new scenarios, including one in
   which a legitimately empty body **is dispatched**.
8. `specs/github-projects-gh/spec.md` carries the `ADDED` requirement and its scenarios.
9. `npx -y openspec validate 0050_02_pre-dispatch-body-presence-guard --strict` passes.
10. A read-through replaying the incident against the amended text yields a **refusal before dispatch**:
    the composed body was non-empty, the value at dispatch is empty, the non-empty and byte-match limbs
    both fail, nothing is sent, both carriers' rows are `not-dispatched`, and the verdict is `refused`.
    Replayed a second time on the `body=` argv spelling, the value-subject rule makes the guard reject it.
11. The verification pass is recorded, including the `ptp-deploy` exclusion and its reason.

## Source

*Part of splitting the temp-file-body-empty-write-guard fix into slices
`0050_01_retire-temp-file-body-admission`, `0050_02_pre-dispatch-body-presence-guard`. This slice depends
on `0050_01_retire-temp-file-body-admission`.*

- A production incident: a Python-written temp file invisible to a later Bash call caused an empty string
  to be dispatched as a GitHub issue body mutation, briefly wiping a live issue.
- `skills/ptp-backlog-write/SKILL.md` — read in full: the emission obligations (~646–686), the pre-dispatch
  snapshot (~691–754), the pre-write field check (~757–783), *Why there is no third check* (~785–808), the
  compose read and its failure path (~539–644), the dispatch table and its fail-closed leaves (~95–188),
  the journal, the six outcomes and fail-stop (~855–990).
- `skills/ptp-github-projects-gh/SKILL.md` — read in full: the shell-invocation contract (~1061–1232),
  rule 3a (~1125–1166), the exit-code / JSON / GraphQL-errors post-dispatch rules (~1168–1200), the closed
  prohibited-verb list (~1201–1212), and the query-vs-mutation confinement (~1213–1228).
- `openspec/specs/backlog/spec.md` (~2321–2358) and `openspec/specs/github-projects-gh/spec.md`
  (~529–652) — the current spec text this change deltas.
- `brainstorm.md` and `design.md` in this folder.
