# Brainstorm — 0087_00 `ptp-run-at-model` spawn fails with "Agent type 'ptp:ptp-run-at-model' not found"

> 2026-09-27. Decision capsule only. Request context: `analysis.md` in this folder (no `prompt.md`).
> Path: **bounded** (superpowers:brainstorming) — the flow being changed already exists in the repo;
> the fix is documentation, spec and tooling, not runtime behavior.

## Decision

Ship analysis options **1 + 2 + 3 together as one slice**, and reject option 4:

1. **Pin the type at the spawn site.** `skills/ptp-run-at-model/SKILL.md` step 5 (`main == claude`,
   lines 187-188) says spawn "via the Agent tool with `model` = the resolved model" and never names
   `subagent_type`. Amend it, and the matching requirement at
   `openspec/specs/run-at-model/spec.md:31-39`, to require `subagent_type: general-purpose` plus an
   explicit prohibition: a skill name (`ptp:ptp-run-at-model` or any other) is never a valid
   `subagent_type`, because `ptp-run-at-model` is a skill, not an agent. Write that prohibition in
   prose only — never as a `subagent_type: …` / `agentType: '…'` example — because the check in (3)
   reads every such spelling as a live spawn site and would fail on its own guard text.
2. **Reword the prose that calls the spawn "a `ptp-run-at-model` subagent"** so no ptp text implies
   the skill is an agent kind. Scope is grep-driven, not the analysis's six-line list: the phrasing
   also appears at `skills/ptp-backlog-run/SKILL.md:47,57,67`, in addition to
   `skills/ptp-deploy/SKILL.md:139,176,183,206,301` and `skills/ptp-backlog-continue/SKILL.md:41`. Replacement wording: "the subagent
   `ptp-run-at-model` spawns" / "the `ptp-run-at-model` main run".
3. **Add a regression check** as a new `scripts/*.js` (zero-dependency Node, `--self-test`, modeled on
   `scripts/check-prompt-budgets.js`) wired as a step in `scripts/ptp-test.js`, asserting (a) step 5's
   `main == claude` spawn text names a `subagent_type`, and (b) every `subagent_type` / `agentType`
   value under `skills/`, `commands/`, `workflows/`, `agents/` is either a harness built-in from a
   fixed allowlist or `ptp:<name>` with an existing `agents/<name>.md`. It must parse every
   spelling already in the tree — `agentType: 'x'` (JS) and, in Markdown, `subagent_type: x`,
   `subagent_type: "x"` and backticked `agentType:'x'` — with optional whitespace after the colon.

**Why one slice, not more.** All three edits are additive constraints on existing text plus one
new check script; none changes what any command does at runtime, the `main == codex` branch is
untouched, and each piece is independently trivial to verify (read the line; run the script).

**Per repo `CLAUDE.md`, the apply step must also** bump `.claude-plugin/plugin.json` and
`.claude-plugin/marketplace.json` from `0.22.0` (suggested: `0.22.1`, a fix with no new capability)
and add a matching row to the README `## Changelog` table (line ~370).

## Material alternatives considered

- **Option 4 — add `agents/ptp-run-at-model.md` so the guessed name resolves. Rejected.** It turns a
  wrong guess into a contract, couples a skill name to an agent identity, puts one agent-level
  system prompt and tool set on every wrapped command, and contradicts the design where the skill
  owns dispatch and the caller supplies the work.
- **Pin `claude` (the harness catch-all) instead of `general-purpose`. Rejected.** `general-purpose`
  is present in the consumer's reported agent list, has the full tool set including `Skill`, and ptp
  already depends on it at `workflows/ptp-branch-prep.js:91` and
  `skills/openspec-archive-change/SKILL.md:66`; `claude` is relied on nowhere in ptp and is not
  guaranteed in every harness.
- **Say "omit `subagent_type`" (the tool defaults to `general-purpose`). Rejected.** An omission is
  a weaker instruction than a pin — the failure mode is precisely a model filling an open slot — and
  it gives the regression check nothing to assert at the spawn site.
- **Options 1 + 2 only, no check. Rejected.** The gap survived since `94aa4e3` (0.1.13) because no
  check reads spawn sites; without (3) the next new spawn site can reintroduce it silently.

## Assumptions

- **Autonomous run.** The brainstorming skill's human approval gate is waived by the caller's
  directive; this capsule is the "short in-chat design" and ptp's reviewers stand in for the yes.
- `general-purpose` exists in every Claude Code harness ptp targets.
- The check's built-in allowlist is a fixed list maintained in the script (`claude`,
  `claude-code-guide`, `Explore`, `general-purpose`, `Plan`, `statusline-setup`); harness types are
  not discoverable at check time, so a new built-in means editing the list.
- Wording edits in (2) do not move any `check-prompt-budgets.js` budget materially; the apply step
  verifies by running `node scripts/ptp-test.js`. The known pre-existing prompt-budgets failure is
  out of scope.
- `openspec/` is gitignored in this repo, so the spec delta ships via the archive step, not the PR.
