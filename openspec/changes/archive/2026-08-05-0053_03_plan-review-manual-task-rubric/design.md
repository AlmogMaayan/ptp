# Design — 0053_03_plan-review-manual-task-rubric

## 1. Where the rubric actually lives, and why two edits reach six commands

There is no shared rubric file. The artifact rubric is authored **inline, once, in
`commands/review-plan.md` step 3** (eight numbered items) with its severity mapping in step 4. The
closed-book variant is authored **inline, once, in `commands/codex-review-plan.md` step 4** (the
*"The audit instructions must tell Codex to:"* bullet list). Every other artifact-review surface
reaches them by reference:

| Surface | How it reaches the rubric |
| --- | --- |
| `/ptp:review-plan` | is `commands/review-plan.md` |
| `/ptp:codex-review-plan` | is `commands/codex-review-plan.md` |
| `/ptp:review-plan-loop` | `ptp-review-loop` `kind=artifact` / `reviewer=superpowers` → "run the `review-plan.md` rubric inline" |
| `/ptp:codex-review-plan-loop` | `ptp-review-loop` `kind=artifact` / `reviewer=codex` → "run the `codex-review-plan.md` closed-book protocol inline" |
| `/ptp:review-plan-full` | drives both loops in sequence |
| `/ptp:full-plan`, `/ptp:full` | run `review-plan-full` per slice |

So the two authoritative edits propagate everywhere with **zero orchestrator changes**. What does
*not* propagate automatically is the human-facing **index** of rubric item names, restated in three
places:

- `commands/review-plan-loop.md` — "…spec-delta format, `tasks.md` quality, reasoning depth, and
  `TLDR.md` sanity."
- `commands/review-plan-full.md` — same sentence.
- `skills/ptp-review-loop/SKILL.md` (the `superpowers`/`artifact` dispatch bullet) — same sentence.

These are summaries, not second definitions, so they cannot cause behavioral divergence — but they
*can* hide the check from a reader. They already demonstrate exactly this drift: all three omit the
`effort.md` sanity item that step 3 carries. Hence the deliberate choice to attach the new check to an
item that already appears in all three (`tasks.md` quality) and to update the three sentences in the
same slice.

## 2. Component interaction — one finding's path through the loop

```
tasks.md  ──►  review pass (b)          rubric item 5 → banned-manual-task finding, High
                    │                    finding text = exact checkbox (subject) + intent-preserving
                    │                    remedy: substitute, else relocate (never delete)
                    ▼
              filter (c1)               manual-check / tests-required drop
                    │                    ── would drop a finding made only of "manually verify"
                    │                    ── 0053_02's carve-out + this slice's finding shape
                    │                       (both conjunctive conditions satisfied) keep it
                    ▼
              filter (c2)               severity partition vs MIN_SEVERITY
                    │                    High ≥ low|medium|high → in scope
                    │                    High <  critical       → below-threshold, listed non-blocking
                    ▼
              confirm (e)               reviewer re-reads tasks.md at the cited checkbox
                    ▼
              fix (g)                   minimal targeted edit to tasks.md: rewrite the checkbox,
                    │                    else relocate its intent OUT of tasks.md into
                    │                    proposal.md > Success criteria as a non-checkbox note
                    ▼                    (annotate / in-file "manual follow-up" move /
                                          mark optional ≠ fix)
              verify (h)                npx -y openspec validate <id> --strict
```

The two seams worth naming:

- **(c1) is the fragile one.** Its written rule drops findings "whose suggested fix consists **only**
  of" `manually verify` / `needs manual QA` / `manual check required` / `verify by hand`. The finding
  this slice emits is *about* a manual task and therefore quotes those strings. Two independent
  defenses: `0053_02` states the carve-out normatively, and this slice mandates a finding shape that
  already satisfies `(c1)`'s own exception ("names a concrete … artifact defect"). Either alone would
  probably work; both together make it deterministic.

  `0053_02`'s carve-out is **conjunctive**, and this slice's mandated shape is written to satisfy both
  of its conditions rather than only the first: the finding's **subject** is the quoted banned task
  line inside the change's own `tasks.md` (condition 1), and its **remedy** is a concrete edit to that
  same file — substitute, else relocate the intent out of the file (condition 2). `0053_02`
  additionally forbids a remedy stated as **bare deletion**, and `0053_01`'s rule is *substituted, and
  only otherwise relocated — never deleted*, so this slice's remedy ladder is exactly those two
  branches and admits no deletion branch of its own. The degenerate "another task already covers it"
  case is branch 1, not a third branch: the offending checkbox is folded into the task that already
  carries the intent. A finding quoting the checkbox but proposing "delete this task" would fail
  condition 2 and be dropped at `(c1)` — which is exactly why the shape is normative here.
- **(g) is where cosmetic convergence could hide.** The fix contract is stated as a *rewrite of the
  checkbox* (or, failing that, a relocation of its intent out of `tasks.md`), with an explicit non-fix
  list, so "resolved" cannot mean "annotated". The non-fix list bans moving the task under a "manual
  follow-up" heading **inside** `tasks.md`; it does not ban — and must not be read as banning —
  `0053_01`'s branch-2 relocation **out of** `tasks.md` into `proposal.md > Success criteria`, which
  is a fix.

## 3. Severity placement — why High and not Critical or Medium

Read the existing step-4 rows as predicates rather than as examples:

| Severity | The predicate the existing rows share |
| --- | --- |
| Critical | the plan is **unusable or self-contradictory** (no proposal; `validate --strict` fails; a delta contradicts `Goals`) |
| High | **a stated rule says X must hold; it demonstrably does not** (a required section is missing; a requirement has no implementing task; a requirement has no scenario; `Source` does not resolve) |
| Medium | the content is **thin** — a judgement call about depth |
| Low | nits |

A banned manual task is precisely the High predicate: `0053_01` states the rule, the checkbox
demonstrably breaks it, and the location is exact. It is not Critical — `/ptp:apply` can still run,
`validate --strict` still passes, and the plan is still coherent. It is not Medium — nothing here is a
depth judgement; a task either needs a human or it does not.

The downstream arithmetic is `review-severity`'s and is untouched: actionable at `low`/`medium`/`high`
→ **WARN**; demoted to reported-only at `critical`, listed under its own severity with the standard
non-blocking marker.

## 4. The executor test — the one idea that keeps this from becoming a keyword hunt

The rule is stated as **who must act**, never as **what words appear**:

> A task is banned when its completion depends on a person acting outside the implementing agent's
> tool reach.

Named shapes are **illustrations of the predicate**, not the predicate. The named vocabulary is
`0053_01`'s and is carried over verbatim — manual QA, manual or exploratory testing, "manually
verify", "verify by hand", "check in the browser", "have a human confirm", "ask the user to try" —
with further illustrations in the same spirit ("visually inspect", sign-off/approval, "test on a
physical device") added on top. Carrying rather than re-inventing the list is what keeps the authoring
rule and its detection from naming different shapes. That framing is what makes the two error
directions tractable:

- *False positive* — "write a Playwright test asserting the banner renders": the executor is the
  agent, so it passes, despite the prose describing clicking and seeing. This exception is stated
  verbatim in **both** rubrics so the Superpowers and Codex reviewers cannot diverge on it. It is
  deliberately **narrow**: the executor test is applied to the checkbox *as a whole*, not to the
  clause naming the test, so "write a Playwright test asserting the banner renders, then manually
  confirm it looks right" is still caught — otherwise the exception would become a way to smuggle a
  human step past `0053_01`'s unaided-completion rule by prefixing it with a test-authoring clause.
- *False negative* — "confirm with the design team before shipping": no banned phrase appears, but the
  executor is a human, so it is caught.

It is also the reason a script (alternative C) was rejected: a regex can only see words, and the Codex
path runs no commands at all, so a script could never be the *shared* mechanism the two reviewers
need.

## 5. Closed-book compatibility

`commands/codex-review-plan.md` deliberately does all reading caller-side and hands Codex one
self-contained prompt with `=== <filename> ===` blocks — `tasks.md` among them — plus a hard "do NOT
run any commands" block. The added audit bullet therefore needs **no** protocol change: the evidence
is already in the prompt. The bullet only has to state the executor test, the exception, the **High**
severity, and the finding shape, so Codex's `VERDICT:` line (whose byte shape is polled by the caller)
computes the same way it does for every other High.

## 6. Spec-capability placement

The rubric's *content* is unspecified today. `review-severity` owns thresholds, actionability and
verdict arithmetic; `review-loop` owns loop mechanics, `(c1)`, the fix pass and the markers; neither
owns "what the artifact reviewer checks". Adding rubric-content requirements to either would put
behavior in a capability whose purpose statement does not cover it. Hence a small new capability,
`manual-task-rubric`, holding exactly the detection/classification/finding-shape/fix contract plus the
summary-sync requirement — and one `plugin-docs` requirement for README, matching how every other
doc-surface change in this repo is specified.

## 7. Rollback

Every edit is additive prose in six files. Rollback = delete the added clause/bullet/sentence
fragments; no data, no config key, no packaging entry, no runtime code is involved, and no other
requirement depends on the added text.
