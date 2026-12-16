# Design — 0043_01_opus-medium-effort-rubric

Architectural drill-down for making `opus.medium` reachable and giving the EFFORT dial a downward
path. `proposal.md > Design` is the summary; this file is the substance: exact before/after shapes,
exact rule wording, insertion points, and the interaction with the prose already in both files.

## 1. Surface being changed

The rubric exists in exactly two places, verified by a repo-wide grep for `Recommended model`,
`two independent dials`, `round up to the safer`, and `Already has a detailed tasks.md`:

| File | Role | Sections touched |
|------|------|------------------|
| `commands/effort.md` | **Authoritative** statement of the rubric | step 3 signal table (line 58), step 4 decision table + framing (lines 60–71) |
| `commands/plan.md` | Mirror, so `/ptp:plan` can write `effort.md` without reading `commands/effort.md` | *Model + effort rubric for `/ptp:apply`* (lines 112, 125, 127) |

Nothing else restates it. `README.md` references `/ptp:effort` twice (line 669 description, line 1193
cheatsheet) without reproducing the table, so it needs no edit. No skill under `skills/` restates the
table. No capability under `openspec/specs/` governs how the pair is *chosen* — see §6.

## 2. `commands/effort.md` step 4 — the decision table

### Before (6 rows, lines 62–69)

| Complexity | Recommended model | Effort |
|------------|-------------------|--------|
| Trivial (1-file, no logic) | haiku | low |
| Standard feature, clear scope, <15 tasks | sonnet | medium |
| Standard feature with fiddly bits, 15–30 tasks | sonnet | high |
| Complex logic / novel pattern / >30 tasks | opus | high |
| Security / concurrency / migration (any size) | opus | high |
| Deep / easy-to-get-subtly-wrong (concurrency, invariants, intricate state) | opus | xhigh |

Reachable pairs: `haiku.low`, `sonnet.medium`, `sonnet.high`, `opus.high`, `opus.xhigh`. Every opus
row pins effort ≥ `high`, so the model dial silently determines the effort dial.

### After (8 rows — two insertions, no row modified or removed)

| Complexity | Recommended model | Effort |
|------------|-------------------|--------|
| Trivial (1-file, no logic) | haiku | low |
| **Mechanical work in a sonnet-scope change whose `tasks.md` leaves no design judgment open** | **sonnet** | **low** |
| Standard feature, clear scope, <15 tasks | sonnet | medium |
| Standard feature with fiddly bits, 15–30 tasks | sonnet | high |
| **Broad blast radius / opus-triggering subject *other than* concurrency, invariants, security, auth, or migration, but `tasks.md` leaves no design judgment open** | **opus** | **medium** |
| Complex logic / novel pattern / >30 tasks | opus | high |
| Security / concurrency / migration (any size) | opus | high |
| Deep / easy-to-get-subtly-wrong (concurrency, invariants, intricate state) | opus | xhigh |

**Row ordering is load-bearing.** The table reads top-to-bottom in increasing capability, and readers
scan it that way. `sonnet | low` therefore goes **after** the `haiku | low` row and **before**
`sonnet | medium`; `opus | medium` goes **after** the `sonnet | high` row and **before** the first
`opus | high` row.

**Both new rows are worded with the same "`tasks.md` leaves no design judgment open" clause** — not
"fully-specified", which is a looser paraphrase. That exact phrasing is what makes the two claims below
literally true: that each new row is the *narrower* of the rows it overlaps (it adds the task-detail
condition on top of a broader row's condition), and that each already has the §3 trigger's condition
built in, so the trigger is not applied to it a second time. A row worded only as "fully-specified
mechanical work" would leave both claims resting on a synonym. Appending both at the bottom would place `sonnet | low` below `opus | xhigh` and
break the monotone reading that makes the table usable as a calibration ladder.

**The `opus | medium` row's condition is deliberately worded as a compound**: an opus trigger fired
*and* `tasks.md` leaves no design judgment open. Wording it as only the second half would let it
capture sonnet-scope changes that already have their own rows.

**The row carries the executional-risk carve-out in its own condition, not just in §3's bullet.** The
carve-out categories — concurrency, invariants, security, auth, migration — are themselves opus
triggers, so a row worded as "any opus-triggering subject with a detailed `tasks.md`" would let a
detailed security or concurrency change land on `opus | medium` *by row match*, never reaching the §3
bullet that was supposed to stop it, and colliding with the existing
`Security / concurrency / migration (any size) | opus | high` row with no stated tie-break. Excluding
those categories in the row text closes that path: such a change matches only the existing `opus | high`
row (or the `opus | xhigh` row), and §3's carve-out then blocks the round-down as well. The exclusion
and the bullet are the same rule stated at the two places a reader can enter the rubric.

**These two rows and the §3 trigger are one rule, not two.** Both new rows are the round-down trigger
already applied and pre-computed into the table, which is why §3's block states explicitly that the
round-down is **not applied a second time** when the anchor row is `sonnet | low` or `opus | medium`.
Without that clause the two mechanisms compound: a change matching the `opus | medium` row would be
rounded again to `opus.low` on the identical condition, which is neither intended nor what §8's
worked examples produce.

### Framing sentence (line 60)

The existing sentence stays and gains a second clause:

> 4. **Produce the recommendation** using this decision table. Model and effort are **two independent
>    dials** — pick each on its own, then combine. The rows below are **non-exhaustive calibration
>    anchors, not an enumeration of the legal pairs**: any `{model}` × `{effort}` combination is a
>    valid recommendation when the two dials independently point there. **When more than one row
>    matches, the row with the more specific condition wins** — the `sonnet | low` and `opus | medium`
>    rows carry a strictly narrower condition than the rows they overlap (they add the `tasks.md`-detail
>    requirement on top of it), so they take precedence over the broader row, not the other way round.

This is the structural fix. Without it, adding two rows teaches "there are now eight legal pairs"
instead of "the rows are examples," and the next missing cell reproduces the bug.

The **most-specific-match** clause is the second half of that fix and is separately load-bearing. Both
new rows overlap rows that already exist — a detailed 37-task cross-cutting change matches the new
`opus | medium` row *and* `Complex logic / novel pattern / >30 tasks | opus | high` — and row order is a
capability ladder, not a first-match order, so without a stated tie-break the table returns two answers
and a reader picks by taste (in practice: the higher one, which is the ratchet again). Naming the
narrower condition as the winner is what makes "`0040_02` and `0040_03` land on `opus.medium` **directly
from a table row**" a mechanical result rather than an assertion.

## 3. `commands/effort.md` step 4 — the round-down trigger block

**Insertion point:** immediately after the existing *"Valid effort tokens: `low`, `medium`, `high`,
`xhigh`…"* paragraph (line 71) and before step 5. It must sit **below** the table, because it is a
modifier applied to a table result, not an input to picking the row.

**Exact text to insert:**

> **Round-down trigger (EFFORT dial only).** When `tasks.md` is already written at a level of detail
> that leaves **no design judgment open** during implementation — each task names the file to touch,
> the concrete edit to make, and how to verify it, so the implementer is *transcribing* decisions
> rather than *making* them (the verification half may be discharged per task or by a `## Verification`
> section that maps back to the same edits and to `proposal.md > Success criteria`; what matters is
> that nothing is left for the implementer to decide, not that every line carries the word *Verify*)
> — round the EFFORT dial **one step down** from the anchor row
> (`xhigh`→`high`, `high`→`medium`, `medium`→`low`) and say so in the justification. **Not applied
> twice:** the `sonnet | low` and `opus | medium` rows already have this condition built into them, so
> when the anchor row is one of those two the round-down is already reflected in the row — take the
> row's effort as written and do not lower it again.
>
> - **EFFORT dial only.** This never lowers the MODEL dial. Every opus trigger — subtlety, blast
>   radius, security/concurrency/migration, cross-cutting reach — still resolves to opus. A detailed
>   `tasks.md` makes the work *cheaper to reason about per task*; it does not make the work *smaller
>   in reach*. The common landing spot for this repo is therefore `opus.medium`.
> - **One step, never two.** `xhigh` rounds down to `high`, never to `medium`. `low` is the floor.
> - **Precedence over the round-up rule.** When a change straddles two levels *and* this trigger
>   fires, **this trigger wins on the EFFORT dial** and the justification MUST name it. The round-up
>   rule continues to govern the MODEL dial unchanged, and continues to govern the EFFORT dial for
>   straddles that have nothing to do with task detail.
> - **Does not fire when the risk is executional rather than design.** Detail in `tasks.md` removes
>   the risk of *deciding wrongly*; it does not remove the risk of *getting a correctly-decided edit
>   subtly wrong*. Concurrency, invariants, security, auth, and data migration keep their `high` /
>   `xhigh` effort no matter how precisely the tasks are written.

### Why each bullet exists

| Bullet | Failure it prevents |
|--------|---------------------|
| EFFORT dial only | Someone reads "round down" and drops opus→sonnet, weakening the model triggers (an explicit non-goal). |
| One step, never two | An `xhigh` concurrency change with a beautiful `tasks.md` falls to `medium`. |
| Precedence | A reader holding both rules picks the conservative one — the round-up — reproducing the ratchet with extra words. This bullet is the single most important sentence in the change. |
| Executional carve-out | The trigger swallows exactly the cases that most need `high`/`xhigh`, converting an upward ratchet into a downward one. |

## 4. `commands/effort.md` step 3 — the counterweight row

The step-3 signal table currently ends its "points toward" column with an untyped advisory:

```
| Already has a detailed tasks.md with TDD steps written | effort can be lower |
```

That phrasing is ambiguous on all four axes that matter — direction is implied, magnitude is absent,
the dial is unnamed, and precedence against the round-up rule is undefined. It becomes a **pointer to
the normative rule** rather than a second, weaker statement of it:

```
| Already has a detailed tasks.md with TDD steps written | Round the EFFORT dial down one step (see the round-down trigger under step 4) |
```

**Why a pointer and not a restatement:** the rule is stated once per file. Two full statements inside
`commands/effort.md` would be the same drift hazard that this change is fixing between the two files.

## 5. `commands/plan.md` — the mirror

Three surgical edits inside *Model + effort rubric for `/ptp:apply`*.

**5.1 — line 112, the legal-pairs example.** Before:

> So `sonnet · high` and `opus · xhigh` are both legitimate (and common) recommendations, not just the
> anchor pairs below.

After: the list gains `opus · medium` — `So sonnet · high, opus · medium, and opus · xhigh are all
legitimate (and common) recommendations, not just the anchor pairs below.` This sentence is where a
reader forms their belief about which pairs exist, so it must name the newly-reachable one explicitly.

**5.2 — line 125, the anchor chain.** Before:

> `haiku · low` → `sonnet · medium` → `sonnet · high` → `opus · high` → `opus · xhigh`

After, inserting one link between `sonnet · high` and `opus · high`:

> `haiku · low` (mechanical copy/config edits) → `sonnet · medium` (typical feature) → `sonnet · high`
> (clear scope but fiddly logic/tests) → `opus · medium` (broad reach or contract subtlety, but
> `tasks.md` leaves no design judgment open) → `opus · high` (subtle or cross-cutting) →
> `opus · xhigh` (subtle *and* high-stakes)

The chain is a monotone ladder; `opus · medium` sits above `sonnet · high` because it needs more raw
capability, and below `opus · high` because it needs less deliberation.

**5.3 — line 127, the round-up rule.** The existing sentence is **kept verbatim**, and the **entire §3
trigger block is appended immediately after it, verbatim** — its opening rule sentence (the three-part
`tasks.md` firing test, the `xhigh`→`high`/`high`→`medium`/`medium`→`low` mapping, the
say-so-in-the-justification instruction, and the **Not applied twice** clause) *and* all four bounding
bullets. Copy §3's text; do not paraphrase it and do not append the bullets without the opening
sentence — the whole point of the mirror is that the two files state one rule. It is followed by a
precedence pointer:

> `commands/effort.md` step 4 is the authoritative statement of this rubric; if this mirror ever
> disagrees with it, `commands/effort.md` wins.

Keeping the round-up sentence untouched is deliberate: this change adds a bounded exception, it does
not repeal the rule. Deleting or narrowing it would be Option B3 from the brainstorm, which trades an
upward ratchet for a downward one.

## 6. Non-obvious wiring and ordering

- **Ordering within `commands/effort.md`.** Step 3 (signal scoring) runs before step 4 (pair
  selection), but the trigger is *applied* after a row is chosen. That is why step 3 only points and
  step 4 states the rule — an agent executing the steps in order encounters the pointer first, then
  the rule at the moment it can act on it.
- **The two files must change together.** They are read by different commands (`/ptp:effort` reads
  one, `/ptp:plan` reads the other) and both write the same `openspec/changes/<id>/effort.md`. A
  half-applied change makes the recommendation depend on which command produced it.
- **Downstream consumers are unaffected.** `commands/apply.md` and `skills/ptp-run-at-model` parse
  line 1 of `effort.md` as `{model}.{effort}`; `medium` and `low` are already valid effort tokens
  (`commands/effort.md` line 71 lists all four). Nothing downstream needs to learn a new token — this
  change only makes an already-legal token reachable from the table. The `{model}.{effort}` contract
  that `openspec/specs/run-at-model/spec.md`, `plan-multiple/spec.md`, `fast-mode/spec.md`, and
  `telemetry/spec.md` consume is unchanged, so **no existing capability is amended**.
- **No *existing* spec capability owns the rubric — so this change creates one.** The four specs
  matching "effort" consume the *token*; none constrains how the pair is *chosen*. The choice
  procedure lived only in command prose until now. This change captures it as a **new** capability,
  `specs/effort-rubric/spec.md`, all `## ADDED Requirements`, with two requirements: the
  non-exhaustive anchor table reaching `opus.medium` / `sonnet.low` (§2), and the round-down trigger
  with its four bounding conditions and its precedence over the round-up rule (§3, §5.3). The delta
  is the acceptance contract that tasks 5.75 checks the amended command prose against; it is synced
  into `openspec/specs/effort-rubric/` by `/ptp:archive`, never hand-created. Recorded the same way
  in `proposal.md > Impact`.

## 7. Interaction with existing prose — full audit

| Existing text | Interaction | Resolution |
|---------------|-------------|------------|
| `effort.md` L60 "two independent dials" | Contradicted by the pair table | Kept; the anchors clause makes it true |
| `effort.md` L58 "effort can be lower" | Weak duplicate of the new rule | Repointed at the rule |
| `effort.md` L71 "Valid effort tokens… `xhigh` is independent of the model choice" | Already asserts dial independence | Kept verbatim; the trigger block goes directly after it, reinforcing it |
| `effort.md` L48–52 opus signal rows | Must not weaken | Untouched — the carve-out bullet re-affirms security/concurrency/migration keep high effort |
| `plan.md` L117 Opus model bullet | Must not weaken | Untouched |
| `plan.md` L119–123 effort bullets | `medium` is already documented as the default | Untouched; the trigger is the mechanism that lets a change actually reach it |
| `plan.md` L127 round-up rule | Would otherwise outrank the trigger | Kept, with the precedence bullet appended |
| `effort.md` L8–15 *Acknowledge the active main agent* (the `roles.main=codex` branch) | Declares that under `roles.main=codex` the Claude model vocabulary does not apply and the runtime model/effort come from `codex.model` / `codex.reasoningEffort`, while the `{model}.{effort}` line and the effort word still use this rubric | **Untouched.** Every edit in §2–§4 lands inside steps 3–4, which that preamble already scopes to the default `claude` direction. Two new reachable pairs change no Codex resolution path: `medium` and `low` were already legal effort words there, and no new model word is introduced. Recorded as a SHALL in `specs/effort-rubric/spec.md` so the new capability cannot be read as overriding that branch |

## 8. Validation against the cited real examples

`0040_02` and `0040_03` are the two hand-overridden `opus.medium` changes. Their archived `effort.md`
justifications already argue the new rule in longhand:

- `0040_02`: *"The reason it is not `opus.high` is that the design decisions are already made and
  written down — `design.md` specifies the exact resolution pseudocode… The apply run is faithful
  transcription against an explicit map."*
- `0040_03`: *"It is not `opus.high` because every decision is already written down. `design.md` gives
  an explicit edit map… The apply run is faithful transcription against that map."*

Under the current table both land on row 4 (`Complex logic / novel pattern / >30 tasks` → `opus.high`)
or row 5 (`opus.high`), and the author had to override. Under the new table both land directly on the
`opus | medium` row: an opus trigger fired (cross-cutting reach over a shared contract) and `tasks.md`
left no design judgment open. Both also pass the executional carve-out — neither is
concurrency/invariant/security/migration work. This is the change's regression test.
