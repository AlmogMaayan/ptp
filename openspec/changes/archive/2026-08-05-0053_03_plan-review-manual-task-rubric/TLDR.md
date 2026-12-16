# TLDR — 0053_03_plan-review-manual-task-rubric

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Teach the plan-review gates to spot a `tasks.md` checkbox that a human — rather
than the agent running `/ptp:apply` — would have to perform, classify it High, and shape the finding
so the review loops rewrite the offending task in place (or, only when nothing automatable exists,
relocate its intent out of `tasks.md` per `0053_01` — never delete it).

## What changes

- `commands/review-plan.md` rubric item 5 gains a **banned-manual-task check**, stated as an
  *executor* test ("who must act?") with an explicit exception for tasks that author automated tests.
- The same file's severity classification gains a **High** row naming that finding, and states the
  required finding shape (exact checkbox + an intent-preserving remedy from `0053_01`'s ordered
  substitute-then-relocate rule, never deletion) plus what does and does not count as a fix.
- `commands/codex-review-plan.md` gains one matching audit-instruction bullet, so the closed-book
  Codex reviewer raises the same finding at the same severity — with Codex still running no commands.
- The three rubric-item summary sentences (`review-plan-loop.md`, `review-plan-full.md`,
  `ptp-review-loop` SKILL) name the new check, so it is visible from the loop surfaces.
- README's `/ptp:review-plan` entry says the gate enforces the rule.
- New spec capability `manual-task-rubric`; one added `plugin-docs` requirement.

Third of three slices: `0053_01` bans authoring such tasks, `0053_02` stops the loop's manual-check
filter from swallowing the finding, and this slice is the detection layer over both.

## Surface area

**Files**
- `commands/review-plan.md` — modified — the authoritative Superpowers artifact rubric: item 5's new
  check, the High classification row, the finding-shape and fix contract.
- `commands/codex-review-plan.md` — modified — one added closed-book audit-instruction bullet.
- `commands/review-plan-loop.md` — modified — rubric-item summary names the check.
- `commands/review-plan-full.md` — modified — rubric-item summary names the check.
- `skills/ptp-review-loop/SKILL.md` — modified — the `superpowers`/`artifact` dispatch bullet's
  summary names the check (the `(c1)` filter itself is untouched — that is `0053_02`).
- `README.md` — modified — the `/ptp:review-plan` entry states the rule.
- `openspec/changes/0053_03_plan-review-manual-task-rubric/specs/manual-task-rubric/spec.md` — added —
  new capability holding the detection, classification, finding-shape/fix, Codex-parity, and
  summary-sync requirements.
- `openspec/changes/0053_03_plan-review-manual-task-rubric/specs/plugin-docs/spec.md` — added — the
  README requirement.

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
None.
