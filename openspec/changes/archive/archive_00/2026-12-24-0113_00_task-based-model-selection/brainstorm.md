<!-- budget-exception: the epic holds two decisions, model selection and run records -->

## Decision

**Part 1: choose the target from the task.**  Before it starts a prompt, brainstorm or plan writing run, the outer session scores the task with a short rubric and passes the resulting `<model>.<effort>` to `ptp-run-at-model`.  The command prints the model and effort it dispatches and where they came from.

The score replaces only the built-in `opus.high`, the last step in `skills/ptp-run-at-model/references/family-default-target.md:28-40`.  A `model:` token and a `models.<family>` entry still win.

Planning reads no such entry today (`:68-70`), so a new `models.plan` lets the user pin `/ptp:plan` and the per-slice plan members.  Like `models.brainstorm-scout`, it is not a command family and has no `codex.*` twin.  Family membership would change how Codex picks the plan model (`skills/ptp-run-at-model/SKILL.md:594-597`).

The rubric sits beside the apply and fix rubrics in `commands/effort.md`.  It reads only text that exists before the run:

- prompt: the request, plus the held understanding on a fix turn;
- brainstorm: a slice's scope and dependency notes, else the request, `prompt.md` and `analysis.md`;
- plan: the `brainstorm.md` that is this run's decision source (`commands/plan.md:32-36`), else the brainstorm inputs above.

For a story id, the epic's `brainstorm.md` is not scored.  The rubric weighs subject risk, reach, and how much is still undecided.  Unclear signals give `opus.high`.  Risky subjects may reach `opus.xhigh`.

The lowest result is `sonnet.medium` for prompt and `sonnet.high` for brainstorm and plan.  It never picks `haiku` or `fable`.

Review runs are not scored.  `ptp-brainstorm-full` and `ptp-prompt-full` use one target for both runs (`skills/ptp-brainstorm-full/SKILL.md:34`, `skills/ptp-prompt-full/SKILL.md:44`), so each gets a separate review target that stays at the family default.  `/ptp:full` hands its brainstorm phase the same two targets (`skills/ptp-full/SKILL.md:73`).  A `model:` token still sets both runs.

**Part 2: record what ran.**  Every spawn prompt names its model and effort, and the run copies them into its stage record as an optional field.  Review records hold one entry per reviewer that ran.  `/ptp:review-fix` runs no reviewer (`commands/review-fix.md:96`), so it records its own run under `fix`.  A code fix writes no stage file today, and that stays.

Writing a brainstorm or a plan leaves no record today, because `stages/brainstorm.json` and `stages/plan.json` belong to the reviews (`openspec/specs/stage-records/spec.md:57-67`).  Two new lifecycle kinds, `brainstorm-run` and `plan-run`, cover them.  Any run that authors a `brainstorm.md` in a change folder, plan and decompose runs included, saves `brainstorm-run` beside it at once.  A plan run saves `plan-run` last, only on success.  `completed` is the only terminal state of both.  A `brainstorm.md` that `/ptp:plan-multiple` moves into another change folder takes its `brainstorm-run` record along, which narrows the rule that deletes `stages/` (`openspec/specs/change-selector/spec.md:404`).  A copied one gets no record.  `/ptp:status` shows the values as notes, and nothing gates on them.

## Alternatives

- Spawn a cheap classifier agent — rejected: it adds a run to every command.
- Score Codex main runs too, through the model map `/ptp:apply` uses — rejected: a `model:` token and `models.*` already do nothing there, and `codex.*` settings alone pick the target.
- Score with a keyword script — rejected: it cannot judge how much is undecided.
- Let each stage write the next stage's target — rejected: a direct `/ptp:brainstorm` or `/ptp:plan` has no earlier stage.
- Use `effort.md` — rejected: planning writes it after `tasks.md` (`commands/plan.md:136-140`).
- Add the plan author's model to `stages/plan.json` — rejected: the review overwrites that file.
- Let a run report its own model — rejected: it cannot know it (`workflows/ptp-full-apply.js:121-122`).

## Assumptions

- A scored target is not a forbidden downgrade.  `/ptp:apply` and `/ptp:review-fix` already use per-task targets (`skills/ptp-run-at-model/SKILL.md:130-131`).  The specs that fix these targets change to match: `openspec/specs/run-at-model/spec.md` (`:197`, `:1175`, `:1682`) and the member targets in `openspec/specs/plan-multiple/spec.md:231`.
- Selection is on by default.  A user config that sets `models.prompt` or `models.brainstorm` keeps that fixed target.  This user's `~/.claude/ptp/config.json` sets both to `opus.high`, so scoring starts there only after those keys are removed by hand.  `/ptp:config` cannot remove a key, and must stop showing `opus.high` as their default (`skills/ptp-config/SKILL.md:226-237`).
- The decompose runs of `/ptp:plan-multiple` and `/ptp:brainstorm-decompose` stay at `opus.high`, because every slice depends on them.  Their per-slice members are scored one by one.
- In the prompt family only runs that restate a request are scored, so `/ptp:learn` and the `/ptp:prompt-write*` commands keep the family default.
- Under `main=codex`, `/ptp:plan` keeps passing `opus.high`, because Codex picks its config tier from that literal (`skills/ptp-run-at-model/SKILL.md:598-613`).  Records and the printed target then name the Codex values, with `codex-default` for one ptp left unset.
- A stage record needs a change folder.  Prompt commands (`skills/ptp-prompt-draft/SKILL.md:32-35`), `/ptp:brainstorm-only` and a brainstorm moved to `openspec/brainstorms/` have none, so the printed target is the only trace.
- The container contract's "review markers" wording widens to allow `brainstorm-run` (`skills/ptp-artifact-contract/SKILL.md:188-189`).
- Old records stay valid without the field.  The two parts can ship separately.
