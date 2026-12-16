# Brainstorm — 0053_03_plan-review-manual-task-rubric

*Autonomous brainstorm run inline from `/ptp:plan` (no clarifying questions; assumptions documented below).*

## Context

The original request: **"the `tasks.md` in the changes should never contain any manual QA or manual
tests or such required as tasks."** That request was split into three slices:

- `0053_01_no-manual-tasks-authoring` — the **authoring ban**: the artifact-authoring surfaces
  (`/ptp:plan` and friends) must not emit manual-QA / manual-test / human-executed checkboxes, and
  the epic's banned-shape vocabulary is established there.
- `0053_02_manual-finding-filter-carveout` — the **filter carve-out**: `ptp-review-loop`'s
  per-iteration `(c1)` manual-check / tests-required drop
  (`skills/ptp-review-loop/SKILL.md`, *### (c) Filter out-of-convergence-scope findings*) must not
  swallow a finding whose *subject* is a banned manual task, even though the finding's text is dense
  with the exact strings `(c1)` matches (`manually verify`, `needs manual QA`, `verify by hand`).
- `0053_03` (this slice) — the **detection layer**: the review gates must actually *find* a
  violation and produce a fixable finding.

Today nothing detects the violation. The Superpowers artifact rubric lives inline in
`commands/review-plan.md` step 3, and its item 5 reads in full:

> 5. **`tasks.md` quality** — small, sequential, independently verifiable tasks; ends with a
>    verification task that maps to `Success criteria`.

"Independently verifiable" is satisfied by *"manually verify the banner renders in Chrome"* — that
task is perfectly verifiable, by a human. Nothing in item 5, and nothing in the step-4
Critical/High/Medium/Low classification, says a task must be executable by the agent that runs
`/ptp:apply`. The closed-book Codex counterpart (`commands/codex-review-plan.md` step 4, *The audit
instructions must tell Codex to:*) has the same hole: it enumerates proposal sections,
cross-artifact consistency, spec-delta format, and line-reference accuracy, and says nothing about
`tasks.md` task shape at all.

Because both rubrics are consumed by reference rather than copied, one edit in each file reaches
every consumer: `skills/ptp-review-loop/SKILL.md` line 583 dispatches
`superpowers`/`artifact` to "run the `review-plan.md` rubric inline", line 584 dispatches
`codex`/`artifact` to "run the `codex-review-plan.md` closed-book protocol inline", and
`commands/review-plan-loop.md` (step 48) / `commands/review-plan-full.md` (step 60) each restate the
rubric only as a one-line *summary* of item names. So `/ptp:review-plan`,
`/ptp:review-plan-loop`, `/ptp:codex-review-plan-loop`, `/ptp:review-plan-full`, and therefore
`/ptp:full-plan` and `/ptp:full`, all inherit the check for free.

## Goals

1. `/ptp:review-plan` raises a finding when `tasks.md` contains a task a human, not the implementing
   agent, must perform.
2. The finding lands at a **defined, blocking** severity in the step-4 classification — not left to
   reviewer taste.
3. The closed-book Codex rubric raises the same finding from the same evidence, so the dual-reviewer
   loop does not disagree with itself.
4. The finding is shaped so that the `ptp-review-loop` fix pass **rewrites the offending checkbox in
   place** rather than reporting it forever.
5. The rubric-summary sentences that name the rubric's items stay in sync, so a reader of
   `review-plan-loop.md` / `review-plan-full.md` / `ptp-review-loop` sees the check exists.
6. README documents that the plan-review gate enforces the rule.

## Non-goals

- Authoring the ban itself, or owning the banned-shape vocabulary — that is `0053_01`.
- Editing `(c1)` or any part of the loop's filter — that is `0053_02`.
- Reviewing *code* for manual-test tasks (`/ptp:review`, `agents/ptp-review.md`): the rule is about
  `tasks.md`, an artifact, so it belongs to the artifact gate only.
- Adding a mechanical lint/grep/regex script or a CI check. The gates are prose rubrics executed by
  a model; a literal string blacklist is out of character for this repo and would both false-positive
  (a task that *authors* an automated test for a "manual" scenario) and false-negative (a human-only
  task phrased without any banned word).
- Retrofitting already-archived changes whose `tasks.md` contains manual steps.

## Options considered

### Option A — Extend rubric item 5 in place, plus a named row in the classification (CHOSEN)

Add a **banned-manual-task check** as a labelled clause of existing item 5 (`tasks.md` quality) in
`commands/review-plan.md`, add a matching bullet to the `codex-review-plan.md` audit instructions,
and name the finding explicitly under **High** in the step-4 classification. Extend the three
rubric-summary sentences to say `tasks.md` quality **(including the banned-manual-task check)**.

- *Risk*: low. Both files are prose consumed by reference; no orchestrator changes.
- *Effort*: low — four surgical edits plus README plus specs.
- *Reversibility*: total (delete the clause).
- *Blast radius*: every artifact review gains one more check. That is the point.
- *Why it wins*: the check **is** a `tasks.md`-quality property, so it belongs in item 5; and item 5
  already exists in both the numbered rubric and in the three summary sentences, which means the new
  check inherits an existing propagation path instead of needing a new one.

### Option B — A new top-level rubric item 9

Add `9. **Banned manual tasks**` as its own numbered item alongside `effort.md sanity` and
`TLDR.md sanity`.

- *Risk*: low-moderate. The three summary sentences enumerate item *names*; a ninth item that is not
  added to all three drifts silently, and the `ptp-review-loop` summary already silently omits
  `effort.md` sanity — proof that this drift happens in practice.
- *Effort*: same as A.
- *Reversibility*: total.
- *Why it loses*: it splits one cohesive concern ("is this a good `tasks.md`?") across two rubric
  items for no gain, and it takes a **new** propagation path when an existing one already works.
  Item 5 is where a reader looks for "what makes a task acceptable".

### Option C — Deterministic pattern check (a script or an inlined regex list)

Ship a literal banned-phrase list (`manually verify`, `manual QA`, `by hand`, …) that the reviewer
greps `tasks.md` against, or a `scripts/*.js` linter the gate shells out to.

- *Risk*: high on accuracy in both directions, as argued in Non-goals. Also structurally wrong for
  the **closed-book** Codex path, which by construction runs **no commands** — a script check could
  never run there, so the two reviewers would permanently disagree.
- *Effort*: highest (new executable surface, new packaging entry in `workflow-packaging`).
- *Reversibility*: poor — a shipped script becomes a contract.
- *Why it loses*: the closed-book constraint alone disqualifies it for half the gates.

**Chosen: Option A.**

## Design decisions

### D1 — Severity is **High**, stated explicitly

The step-4 classification currently reads:

- **Critical** — `proposal.md` missing; `validate --strict` fails; a spec delta contradicts `Goals`.
- **High** — a required `proposal.md` section missing/empty; a spec-delta requirement with no
  implementing task; a requirement with no scenario; `Source` doesn't resolve.
- **Medium** — shallow content.
- **Low** — nits.

A banned manual task is a **definite violation of a stated authoring rule with a concrete in-place
fix** — structurally identical to the existing High rows (each of those is "a rule says X must be
present/resolvable; it isn't"). It is not Critical: the plan is still coherent and
`validate --strict` still passes, so `/ptp:apply` is not endangered the way a missing proposal or a
contradictory spec delta endangers it. It is not Medium: Medium is reserved for *shallowness*
(judgement calls), and this is binary.

The practical consequence of High is the one we want: at the default `review.minSeverity = low` —
and equally at `medium` and `high` — the finding is actionable, so `/ptp:review-plan` returns
**WARN** and the fixing loops fix it. Only an explicit `minSeverity = critical` demotes it to
reported-only, which is the operator deliberately opting out, consistent with how every other High
behaves.

### D2 — The finding must carry a concrete rewrite (the `0053_02` seam)

`ptp-review-loop`'s `(c1)` drops any finding "whose suggested fix consists **only** of" the phrases
`manually verify` / `needs manual QA` / `manual check required` / `verify by hand`. A naive finding
here — *"task 4 says 'manually verify the banner'"* — is text that quotes those very phrases.
`0053_02` guarantees such a finding is not dropped; this slice's job is to make sure the finding is
**genuinely** the kind that should survive, by requiring its shape:

- it names the **exact offending checkbox** (its line text), and
- it states the **concrete automatable replacement** (or deletion, when the coverage already exists
  elsewhere).

That is a defect pointer, which even `(c1)`'s own written exception already admits ("A finding that
names a concrete code or artifact defect **AND** additionally mentions a missing test stays in
scope"). So the two slices meet cleanly: `0053_02` states the carve-out normatively; `0053_03`
emits findings that deserve it. **Assumption A1** below records the dependency direction.

### D3 — What counts as banned: the *executor*, not the subject

The test is **who must act**, not what the task talks about. A task is banned when its completion
depends on a person doing something outside the implementing agent's tool reach — running a UI by
hand, eyeballing a rendering, exploratory/manual QA passes, "have the user confirm", sign-off and
approval steps, "test on a physical device", "check in a real browser".

A task that **authors an automated test** for a user-facing behavior is explicitly **fine**, even
though its prose mentions clicking and seeing. So is a task that runs a command and asserts on its
output. Stating this exception inside the rubric is what keeps the check from degenerating into a
keyword hunt (the failure mode of Option C).

### D4 — What counts as a fix

The fix pass must **rewrite the checkbox in place**: replace it with something the apply agent can
execute (an automated test, a command plus an assertion on its output, a file/content check), or
delete it when no automatable equivalent exists and the coverage is already provided by another
task. Explicitly **not** a fix: annotating the task ("(manual)"), moving it under a "manual
follow-up" heading, marking it optional, or converting it to a note. Without this clause a loop
could "resolve" the finding cosmetically and converge on an artifact that still violates the rule.

### D5 — Codex gets a matching instruction, not a matching mechanism

The closed-book prompt already inlines the full text of `tasks.md` under `=== tasks.md ===`, so the
evidence is present with no protocol change. One new bullet in the *audit instructions must tell
Codex to* list, phrased to produce the same severity and the same finding shape as D1/D2, is
sufficient — and is the only kind of change compatible with "Codex runs NO commands".

## Assumptions

- **A1** — `0053_01` establishes the authoring ban and the canonical banned-shape vocabulary, and
  `0053_02` establishes the `(c1)` carve-out. Because those slices are planned concurrently with
  this one and are not yet archived, this slice **describes** the banned shape in its own rubric text
  (the reviewer needs a self-contained rule to apply) and **points at** `0053_01` as the normative
  authoring source rather than citing a specific heading inside it that may be named differently.
  If `0053_01` lands a differently-worded vocabulary, the rubric text is the follower and should be
  aligned to it, not the reverse.
- **A2** — No new capability spec exists for the artifact rubric; the rubric's *content* is
  unspecified today (only its severity/threshold behavior is, in `review-severity`). This slice
  therefore introduces a small new capability rather than editing `review-severity` (which owns
  thresholds, not rubric items) or `review-loop` (which owns loop mechanics, not rubric content).
- **A3** — README is the only doc surface needing an update; `agents/ptp-review.md` is the *code*
  reviewer and stays untouched.
- **A4** — No `/ptp:version` changelog row is authored here; version rows are `/ptp:version`'s job.

## Risks

- **False positives on test-authoring tasks** — mitigated by the explicit D3 exception.
- **Cosmetic fixes** — mitigated by D4's explicit non-fix list.
- **Loop non-convergence** if a finding is raised on a task that genuinely cannot be automated —
  mitigated because D4 permits deletion, and because the loop's existing rejection carry-over plus
  iteration cap already bound the failure.
- **Rubric-summary drift** — mitigated by editing all three summary sentences in the same slice, and
  by a spec requirement that names all three files.
- **Sibling contradiction with `0053_01`'s vocabulary** — mitigated by A1's follower rule.

## Success criteria

- `commands/review-plan.md` item 5 contains a named banned-manual-task check with the executor test
  and the test-authoring exception; the step-4 **High** row names the finding.
- `commands/codex-review-plan.md`'s audit-instruction list contains a matching bullet demanding the
  same severity and finding shape.
- `commands/review-plan-loop.md`, `commands/review-plan-full.md`, and
  `skills/ptp-review-loop/SKILL.md` name the check in their rubric-item summaries.
- README's `/ptp:review-plan` entry says the gate enforces the no-manual-task rule.
- `npx -y openspec validate 0053_03_plan-review-manual-task-rubric --strict` passes.
