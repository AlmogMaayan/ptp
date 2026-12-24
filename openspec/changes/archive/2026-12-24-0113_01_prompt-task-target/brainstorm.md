## Decision

Before a prompt command restates a request, the outer session scores that request and picks the model and effort from the score.

The score replaces only the built-in `opus.high`, step 3 in `skills/ptp-run-at-model/references/family-default-target.md:37`.  A valid `model:` token and a valid `models.prompt` entry still win.

The rubric is a new section in `commands/effort.md`, beside the apply and fix rubrics.  It reads subject risk, reach and how much is undecided as low, middle or high, and a short first-match table turns the readings into one target.

The rule for when to score, which runs are scored and how the target is printed goes in a new *Scored target* section of `family-default-target.md`, because the prompt skills already cite that file.

`/ptp:prompt-full` and `/ptp:prompt-fix-full` use one target for both of their runs today (`skills/ptp-prompt-full/SKILL.md:44`).  They get a separate review target that stays at the family default.

## Alternatives

- Two free dials with anchor rows, as the apply rubric has — rejected: this score is made on every prompt command from a few sentences, and a closed table gives the same answer twice.
- Put the scoring rule in `ptp-prompt-draft` — rejected: `ptp-prompt-new`, `ptp-prompt-full` and the later brainstorm and plan slices need the same rule.
- Score the review run too — rejected: a review stays at the family default for the whole epic, and a low score would weaken the check exactly where the draft is weakest.
- Hard-code the prompt rule in every spec text — rejected: later slices would have to rewrite each one.  The shared texts say "scored run" and only one table lists the runs.

## Assumptions

- On a fix turn the correction and the held understanding are scored as one task, because the run restates both (`skills/ptp-prompt-draft/SKILL.md:78-83`).
- An unclear signal gives `opus.high` even when subject risk is high, because the scope names no exception.
- Every main run of a command that has a scored run prints its target, the unscored review run included.  A token or a config entry prints as the source too.
- `/ptp:config` shows the text `scored per task` as the default of `models.prompt`.  The editor only displays a default and never writes it (`skills/ptp-config/SKILL.md:520`).
- Under `main=codex` nothing is scored, because `codex.*` settings alone pick a family command's target there (`skills/ptp-run-at-model/SKILL.md:594-597`).
- The spec `ptp-prompt-new` also changes, because it fixes the audit row that names the command (`openspec/specs/ptp-prompt-new/spec.md:41`).
