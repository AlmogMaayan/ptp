## Decision

The user can pin the model of every planning run with one new config key, `models.plan`.

The *plan target* is a valid `models.plan` entry, else the built-in `opus.high`.  It applies to steps 2-6 of `/ptp:plan` (`commands/plan.md:42-52`) and to each per-slice member of `/ptp:plan-multiple` (`commands/plan-multiple.md:296-298`).

Both commands print the target and its source before each main run, by the printing rule of `0113_01_prompt-task-target`.

Like `models.brainstorm-scout` (`skills/ptp-config/SKILL.md:254`), the key is not a command family and has no `codex.*` twin.

Under `main=codex` the entry is ignored.  The caller still passes `opus.high`, because Codex picks its config tier from that literal (`skills/ptp-run-at-model/SKILL.md:598-613`).

The decompose run of `/ptp:plan-multiple` stays at `opus.high`, because every slice depends on it.

## Alternatives

- Make `plan` a sixth command family — rejected: family membership moves the Codex plan model from the judgment tier to a family chain (`skills/ptp-run-at-model/SKILL.md:594-597`).
- Reuse `models.plan-review` for planning — rejected: a user could not pin planning without also pinning its review.
- Add a `model:` token to the plan commands — rejected: out of scope, and the config key already pins the target.
- Ship the pin together with a target scored per task — rejected: the pin works alone, and both together were too large for one review.

## Assumptions

- The pin also covers the single `/ptp:plan` that `/ptp:plan-multiple` falls back to, because that run is an ordinary `/ptp:plan` — `commands/plan-multiple.md`, *Fallback path*.
- No script reads `models.*` keys, so no validator changes — a search of `scripts/`, `hooks/` and `workflows/` finds only the scout agent's name in `scripts/check-prompt-budgets.js:44`.
- `fast:` in `/ptp:full` and `/ptp:full-plan` behaves as before, because their plan phase still runs the decompose run at `opus.high` — `openspec/specs/fast-mode/spec.md:97`.
