# Design — 0054_01 verify review gate and reconcile marker specs

## 1. The gate chain, as actually implemented

Three surfaces form one chain. This section records what each contributes, because the added spec
scenarios are assertions **about** these mechanics and a future reader needs to see the wiring to
judge whether a scenario still describes it.

### 1.1 `workflows/ptp-full-apply.js` — the per-slice gate

The story loop is strictly sequential (one story per iteration, no concurrency). Per story it spawns
an apply agent, then a review agent, and — only where the review returned a fix target outranking the
running model — exactly one escalated review agent. The tail of the iteration:

```js
const storyRecord = { id: s.id, applyOk: true, apply, review: finalReview || null }
if (escalatedFrom) storyRecord.reviewEscalatedFrom = escalatedFrom
results.push(storyRecord)

if (escalationHalt) { halted = { id: s.id, reason: escalationHalt }; break }

if (!finalReview || finalReview.terminalState !== 'BOTH_PHASES_DONE') {
  halted = { id: s.id, reason: `review did not converge (…)` }
  break
}
```

Four properties, each of which the added requirement pins:

1. **Sole green value.** The comparison is `!== 'BOTH_PHASES_DONE'`. `PHASE1_CAP`, `PHASE2_CAP`, and
   any future terminal value are non-green by construction — the gate is an allowlist of one, not a
   denylist that a new state could slip past.
2. **The gate reads the final review.** `finalReview` is assigned `escReview` at line 277 when an
   escalation ran; the superseded first result moves to `storyRecord.reviewEscalatedFrom` and is never
   read again. So the escalated verdict decides, and a green *first* run cannot be resurrected.
3. **Absent is not green.** `!finalReview` halts. A review agent that returned nothing — a crash, a
   schema-rejected payload — is a halt, not a pass.
4. **The halt stops the run.** Both halts `break`, so the *next* story's apply never starts. This is
   what prevents building on unreviewed code, and it is why the epic-level collapse below can be
   all-or-nothing without a second check.

Note also the deliberate ordering: `escalationHalt` is consumed **before** the gate, with a comment
saying so, precisely so `FIX_TARGET_ESCALATION` never reaches the gate and the gate's literal
comparison stays exhaustive. The added requirement records this ordering as intentional, so a future
refactor that "simplifies" by folding the two checks together is visibly a spec change.

### 1.2 `skills/ptp-full/SKILL.md` — Phase B has one door

Phase B is entered only when every slice's plan-review reached a green state, and it is three numbered
steps. Step 1 reads each slice's `effort.md` and derives its `{ model, effort, reviewModel,
reviewEffort }`; it spawns no agent and applies nothing, so it cannot be an apply path. Step 2 is the
`ptp-workflow-cache-heal` step plus:

```
Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })
```

Its step 3 names the apply-convergence gate and attributes it to the workflow ("the workflow stops the
loop"), i.e. the skill does not re-implement a gate. There is no alternate apply path in the file, and
its hard rules restate that code is applied only in Phase B. So `/ptp:full` cannot reach a processed
slice except through §1.1's gate.

### 1.3 `skills/ptp-backlog-run/SKILL.md` — the epic-level collapse

`processed` is defined as "the epic's `/ptp:full` converged end to end", with entry status `in-review`.
The collapse is documented as all-or-nothing with its rationale attached: a slice in
`applied (review pending)` means code applied without its review converging, and calling that success
"would let the runner start the *next* epic on top of unreviewed code — the exact hazard
`ptp-full-apply` halts on." WRITE 2 then has exactly two branches — converged → `in-review`, not
converged → `blocked` + halt — and `in-review` is the commit stage, so a partial write cannot produce
it.

**Chain:** `BOTH_PHASES_DONE` per slice → no `halted` → every slice `processed` → WRITE 2 converged →
`in-review`. Each arrow is a documented rule; none is inferred. That is the finding, and §3's added
requirements are its durable form.

## 2. The two contradictions, and which text wins

### 2.1 Does a `kind = code` marker get written?

| Surface | Says |
|---|---|
| `openspec/specs/review-severity/spec.md:48-49` | `kind = code` SHALL write **no** marker |
| `openspec/specs/review-loop/spec.md:165` | `kind = code` → `reviews/code.json` |
| `openspec/specs/review-loop/spec.md:203-206` | the `ptp-review` workflow agent writes **exactly one combined marker** at its terminal point |
| `openspec/specs/review-loop/spec.md:263-266` | scenario: *Code kind writes a code marker* |
| `agents/ptp-review.md:226+` | `## Review-convergence marker` — performs the write |

The resolution is not a preference. `review-severity`'s sentence is the tail of a
*"…SHALL be unchanged"* list written when `0040_03` archived, describing a property of a pre-existing
agent at a time when no code marker existed. `review-loop` is the capability that *owns* the marker,
and `0052` shipped it deliberately; the implementation follows `review-loop`. A stale
"nothing changed here" clause cannot outrank the capability that later changed exactly that thing.

The repair is a **citation, not a restatement**. Replacing the sentence with `review-loop`'s rule
copied into `review-severity` would re-create the drift on the next marker change (and `0054_02` is
one). So `review-severity` will say that marker behavior is `review-loop`'s and that this capability
asserts nothing about it — one owner, one statement.

### 2.2 Which digests exclude marker directories?

`skills/ptp-review-loop/SKILL.md` computes the fingerprint over five inputs; three are digests
(`trackedDigest`, `untrackedDigest`, `contractDigest`). Its *Exclusions* section states the `reviews/`
exclusion holds for **every** input, then explicitly flags the divergence:

> **The capability text should be amended to carry this exclusion on all three digests**; until it is,
> **this section is the operative algorithm** and both writer and reader follow it.

The capability (`review-loop/spec.md:986-987`) excludes `reviews/` from the **contract set** only, and
defines the other two digests as the plain `git diff <merge base>` and the full
`git ls-files --others --exclude-standard` list — both of which, read literally, *include* marker
files.

Two independent failures follow from the narrow reading, wherever `openspec/` is tracked:

- **Self-invalidation.** The fingerprint is computed immediately before the marker write (the ordering
  rule says so). The write then lands inside `trackedDigest`/`untrackedDigest`'s view. Recomputing at
  check time therefore *always* differs — no marker can match itself, condition 4 of the skip
  predicate can never be satisfied, and the feature is inert.
- **Sibling invalidation.** A multi-story `/ptp:full-apply` writes one marker per story. Story 2's
  marker write moves story 1's digests, invalidating a marker for a write that changed no reviewed
  content. A marker is never reviewed content.

The exclusion is therefore not an optimization; it is a precondition of the feature functioning. And
it is **narrowing, never weakening**: it removes marker files and only marker files from view, so no
reviewed content escapes either digest and the predicate still rejects any edit to any reviewed file.
Writer and reader apply the identical exclusion, so the value stays reproducible.

In this repository `openspec/` is gitignored, so git is blind to marker files already and both
readings agree. The defect is latent here and fatal elsewhere — which is the argument for fixing it in
the spec rather than waiting for a repository that exposes it.

## 3. Delta shapes

| Capability | Operation | Requirement |
|---|---|---|
| `full-apply-review-target` | ADDED | *The per-slice review-convergence gate is exhaustive and reads the final review* |
| `backlog-run` | ADDED | *An epic reaches `in-review` only through every slice's converged review* |
| `review-severity` | MODIFIED | *Workflow review agent applies the review.minSeverity threshold* |
| `review-loop` | MODIFIED | *The code review-convergence marker carries a content fingerprint* |

**Why ADDED and not MODIFIED for the first two.** Neither capability currently states the property
being recorded. `full-apply-review-target`'s existing escalation requirement asserts that
`FIX_TARGET_ESCALATION` is never gate-success — a statement about one value, not about the gate's
shape. `backlog-run`'s existing `in-review` requirement covers WRITE 2's branches — one level below
the chain. Folding either into its neighbour by MODIFIED would force reproducing a long unrelated
requirement and would bury the new assertion inside text about escalation targets or write protocols.

**Why MODIFIED and not ADDED for the second two.** Both repairs change text *inside* an existing
requirement; OpenSpec has no partial-edit operation, so the whole requirement is reproduced with the
change applied. This is where the transcription risk lives, and why a scenario-heading comparison is
an explicit task rather than a hope.

**Requirement naming.** The two ADDED requirement names are checked against the live spec's existing
`### Requirement:` headings for that capability before writing, so an ADDED delta cannot collide with
an existing requirement name at archive time.

## 4. Ordering and independence

Authoring order: `review-loop` delta → `review-severity` delta → `skills/ptp-review-loop/SKILL.md`
edit → the two ADDED deltas → heading comparison → validate. The `review-loop` delta comes first
because the SKILL.md edit is only truthful once the capability carries the exclusion; writing the doc
edit first would leave the tree in a state where the skill claims agreement with a spec that does not
yet agree. The two ADDED deltas are independent of the other three and of each other.

**All four deltas were authored during planning and already sit in the change folder**, so that
ordering constraint is already discharged — it is recorded here as the rationale for the state the
folder is in, not as a sequence the implementing agent re-executes. The remaining implementation work
is the one SKILL.md edit plus verification, and `tasks.md` is therefore ordered for *verification*
(SKILL.md edit first, then the per-capability delta checks) rather than for authoring. The two orders
differ deliberately and do not conflict, because the authoring constraint is already satisfied: the
`review-loop` delta has carried the exclusion since planning.

**What "truthful" means here, precisely.** The delta carrying the exclusion is not the same as the
*live* `openspec/specs/review-loop/spec.md` carrying it — a delta reaches the live spec only at
`openspec archive`, long after this slice is implemented. So the SKILL.md wording must be true in
both moments, and task 1.2(a)/(e) constrain it accordingly: it attributes the exclusion to the
`review-loop` fingerprint requirement **as amended by this change**, rather than claiming the shipped
spec file already says so. Written that way it is accurate the moment it is made and stays accurate
after archive; the earlier hedge it replaces was inaccurate in the opposite direction, describing a
permanent divergence where there is only a pending sync.

Nothing here depends on another slice, and nothing here changes runtime behavior, so there is no
migration, no rollback script, and no deploy ordering. Rollback is `git checkout` of the four delta
files and the one skill file.

## 5. Verification approach

Three of the four success criteria are text assertions over files this change writes, checkable by
grep-shaped commands the implementing agent runs and reads:

- no delta, and no live capability other than `review-severity` itself, asserts the "writes no
  review-convergence marker" claim — `openspec/specs/review-severity/spec.md:48-49` still carries the
  sentence the MODIFIED delta removes, because a delta reaches the live spec only at `openspec
  archive`, so that one match is expected during apply rather than a failure;
- the `review-loop` delta's exclusion paragraph names `trackedDigest` and `untrackedDigest`;
- `skills/ptp-review-loop/SKILL.md`'s `## Code-marker fingerprint` section carries no "should be
  amended" / "operative algorithm" hedge — the unrelated condition-6 notice in `## Code-marker skip
  eligibility` is out of scope and stays.

The fourth is the transcription-fidelity check between each MODIFIED delta and its live spec, run at
**two** levels: the scenario-heading superset check, and a body-level diff of the whole requirement
block admitting only the intended edits. Both are needed — a heading superset proves no scenario was
*dropped*, but says nothing about a normative paragraph deleted between headings or a WHEN/THEN
rewritten beneath one, which is the failure mode the "reproduce the complete requirement" rule is
guarding against. The fifth gate is `openspec validate --strict`.

There is deliberately **no** runtime test for the exclusion. In this repository `openspec/` is
gitignored, so a test that hashed the tree before and after a marker write would pass identically
under both the old and the new wording — it would assert nothing while appearing to. Writing a
green-but-vacuous test would be worse than recording the limitation.
