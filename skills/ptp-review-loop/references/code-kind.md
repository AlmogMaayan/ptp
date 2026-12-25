# The code kind

Loaded by `skills/ptp-review-loop/SKILL.md` when `kind = code`. The subject is a change's code diff. Follow `SKILL.md` except where this file says otherwise.

## Precondition

The caller verifies that `openspec/changes/<change-id>/` exists, and redirects to `/ptp:plan` if it is missing.

## Review pass (step (b))

- `ptp`: invoke the `ptp-requesting-code-review` skill (or `superpowers:requesting-code-review` under `tdd-plugin=superpowers`). Load the contract (`proposal.md`, `design.md`, `tasks.md`, `specs/**/spec.md`) and the merge-base diff (`git merge-base HEAD master` → `git diff <base>...HEAD`) and pass them as context.
- `codex`: run the `codex-review.md` protocol inline. Read the contract, capture the merge-base diff, and run `npx -y openspec validate <change-id> --strict` and any relevant tests, all yourself. Build one closed-book prompt with all of this inlined, and pipe it to `codex exec -s read-only` over stdin.

The required set of a Codex payload is exactly: the contract artifacts (`proposal.md`, `design.md` when present, `tasks.md`, `specs/**/spec.md`), the merge-base diff, the `openspec validate --strict` result, the test results, and the cited source excerpts.

## Fix (step (g2))

Edit source files directly. **Never** invoke `/ptp:apply`. **Never** commit.

## Verify (step (h))

Run tests, lint and typecheck for the files touched this iteration. Measure no artifact size.

## Finding key

```
key = {
  normalized_repo_path: path with backslashes normalised to forward slashes,
  line_range_bucket:    round(first_cited_line / 5) * 5,   // tolerates the small line drift a fix introduces
  severity:             Critical | High | Medium | Low,
  summary:              finding_one_line_description[:60]
}
```

A finding with an unrankable severity is in scope, so it needs a key too. Its `severity` is the reviewer's raw label verbatim (e.g. `Blocker`), or `<unlabeled>` when none was emitted.

## At a terminal state

**Next command at `DONE`:** `/ptp:archive <change-id>` (or `/ptp:status` first).

**The marker** is `stages/code.json`: pass `--kind code`. The `status` capability's **code review** row reads it. The marker does not depend on that row: it makes the fact of a converged code review discoverable after the session ends.

- **`gateState`** is a field of this kind only: the terminal vocabulary of the run that produced the marker, taken from that run's **own** terminal outcome. A standalone loop passes `"LOOP_DONE"` at `DONE` and `"LOOP_CAP"` at the cap. A two-phase `-full` run passes `"BOTH_PHASES_DONE"`, `"PHASE1_DONE_CODEX_SKIPPED"`, `"PHASE1_CAP"` or `"PHASE2_CAP"`. It keeps a mode-skipped run from being read as a plain both-phases run. It is reported, never used to decide skip eligibility.
- **`fingerprint`** is added by the script; never pass it. Write the record after the last fix edit and its verification, so the fingerprint describes the signed-off state. When it is missing, the script prints one `fingerprint:` line, and the report passes it on.
- **`reviewers`** is load-bearing here: **condition 6** of `skills/ptp-review-loop/references/code-marker-skip-eligibility.md` tests it against the reviewer set a review invoked at check time would run. The legacy literal `"superpowers"` satisfies that condition exactly as `"ptp"` does.

**Never skip a review on anything but an eligible marker.** The six conjunctive conditions in that file are the only basis for skipping an otherwise-mandatory code review. Evaluating them never mutates a marker, and any ineligible outcome runs the review exactly as it would without a marker. Condition 6 is resolved against `ptp-codex-mode`'s decision contract **at check time**, never against a mode carried by the marker.
