<!-- materialized from prompt.md by /ptp:full -->
# Prompt

## Understanding

Make `/ptp:prompt`, `/ptp:prompt-fix`, and `/ptp:prompt-write` run their real work through
`ptp-run-at-model`, the same way the other ptp commands do, instead of directly in the main session.

Today none of the three spawns a model-targeted subagent, and none supports the `model:` override
token:

- `skills/ptp-prompt-draft/SKILL.md` lines 27-28 and 68 state "It does **not** invoke
  `ptp-run-at-model` ... There is no subagent dispatch" and "No `ptp-run-at-model` wrap."
- `skills/ptp-prompt-write/SKILL.md` never mentions `ptp-run-at-model` or a spawned run; it only
  runs the branch guard and writes `prompt.md` in-session.
- `commands/prompt.md` line 8 and `commands/prompt-fix.md` line 8 say "No selector, no token
  parsing", so `model:fable.high` in the argument text is treated as part of the request.
- `skills/ptp-run-at-model/SKILL.md` lines 294-298 list the commands supporting the `model:` token
  (`brainstorm`, `prd`, `brainstorm-full`, `prd-full`, `analyze`); the `prompt*` family is absent.

The change:

1. Each of the three commands names a default target and, via `ptp-run-at-model`, spawns one
   foreground subagent at that model (or runs the `codex exec` shell-out when `roles.main=codex`),
   then relays the terminal result to the session.
2. Each of the three commands opts into the `model:<model>.<effort>` override token defined in
   `skills/ptp-run-at-model/SKILL.md` (§ *Optional caller-side `model:` override token*), so e.g.
   `/ptp:prompt model:fable.high <request>` runs the drafting subagent on Fable at high effort. The
   token is parsed and stripped in the outer session before the remaining free text is used, per
   that section's strip-before-use ordering.
3. `skills/ptp-prompt-draft/SKILL.md` and `skills/ptp-prompt-write/SKILL.md` are rewritten to drop
   their "no `ptp-run-at-model` wrap / no subagent dispatch" rules and to describe the wrapped flow.
   `commands/prompt.md` and `commands/prompt-fix.md` stop saying "No token parsing".
4. `skills/ptp-run-at-model/SKILL.md` is updated in two places: the supporting-caller list for the
   `model:` token (lines 294-298) and the spawn-site audit table (line 128) both gain the three new
   sites.

## Assumptions

- The default target is `opus.high` for all three commands — the same tier as `brainstorm`, `prd`,
  and `analyze`, which are the commands the `model:` token already supports.
- The accumulated understanding still lives only in the outer session's conversation context. On
  `/ptp:prompt-fix` (and on `/ptp:prompt-write`) the outer session passes the prior understanding
  into the subagent's prompt, and the subagent returns the restated understanding as its relay
  payload. The subagent itself holds no cross-turn state.
- Because a `ptp-run-at-model` main run is non-interactive in both directions
  (`skills/ptp-run-at-model/SKILL.md` lines 82-84), `AskUserQuestion` is no longer used inside the
  drafting work. The subagent lists assumptions and open questions in its restatement; the outer
  session performs the "confirm or `/ptp:prompt-fix`" ask after the relay, which is what step 3 of
  `ptp-prompt-draft` already describes.
- `/ptp:prompt-write` stays write-capable: its `ptp-branch-guard` preamble keeps running in the
  outer session (step 2 of the `ptp-run-at-model` contract), and the subagent then writes
  `prompt.md`. `/ptp:prompt` and `/ptp:prompt-fix` remain read-only: no branch guard, no file
  writes.
- The `fast:` switch, the telemetry command bracket and run ledger, and the `main=codex` direction
  come along automatically because they are part of the `ptp-run-at-model` contract; no separate
  wiring is added for them.
- This lands as one ptp change (proposal, design, tasks, spec deltas) with the plugin +
  marketplace version bump and README changelog row the project `CLAUDE.md` requires.
- Open question, resolved by assumption absent an answer: `/ptp:prompt-write` could use a cheaper
  default (e.g. `sonnet.medium`, like the archive family) since it mostly writes an already-drafted
  transcript. Kept at `opus.high` for all three so the `prompt*` family behaves uniformly; the
  `model:` token allows a per-invocation downgrade.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-09-11.
