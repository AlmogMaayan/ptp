# TLDR — 0031_01_fast-mode-switch-contract

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Define a per-invocation `fast:on` / `fast:off` switch (default off) that any
`ptp-run-at-model`-backed command accepting free-text or selector arguments can carry in its argument text
(the workflow-backed `full` family follows in slice `0031_02`), documented once in `ptp-run-at-model`, which
validates the token, runs a
read-only preflight on Claude Code's session-level fast-mode settings, announces exactly one outcome
(no-op / verified / advisory), and records the request in the spawn prompt for an opus `main=claude` run —
without ever claiming to enable fast mode itself.

## What changes

- New single-source section in `skills/ptp-run-at-model/SKILL.md`: `fast:on` / `fast:off` grammar, two-stage
  detect-then-validate, refusal contract, strip-before-use ordering.
- `fast:on` triggers a read-only fast-mode preflight (layered settings files +
  `CLAUDE_CODE_DISABLE_FAST_MODE`) announcing **exactly one** of four outcomes, first match wins in this
  precedence order: `main=codex` no-op → non-opus no-op → verified-on → non-blocking advisory.
- One informational fast-mode line added to the spawn prompt when fast is on **and** the resolved model is
  `opus` **and** `main=claude` (model and effort unchanged).
- Generic caller obligation: every `ptp-run-at-model` caller **that accepts free-text or selector arguments**
  inherits the switch — no per-command edits, no enumerated list.
- New hard rule: ptp never enables fast mode and never writes `fastMode` to any settings file.
- README: new per-invocation-switches section, a Quick-reference line, and a `0.2.3` version-history row;
  both plugin manifests bumped `0.2.2` → `0.2.3`.
- Out of scope (slice `0031_02`): the workflow-backed `full` family.

## Surface area

- **Files**
  - `skills/ptp-run-at-model/SKILL.md` — modified — adds the `fast:` switch contract, a hard rule, and a
    frontmatter clause.
  - `README.md` — modified — per-invocation-switches section, Quick-reference line, version-history row.
  - `.claude-plugin/plugin.json` — modified — version `0.2.2` → `0.2.3`.
  - `.claude-plugin/marketplace.json` — modified — version kept equal at `0.2.3`.
  - `openspec/changes/0031_01_fast-mode-switch-contract/specs/run-at-model/spec.md` — added — three new
    requirements with scenarios.
- **Classes / components** — None.
- **Methods / functions** — None.
- **Models / data** — None. (No new ptp config key; the only fast-mode state is Claude Code's own `fastMode`
  setting, which ptp reads but never writes.)
