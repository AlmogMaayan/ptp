# Prompt

## Understanding

The user asked: "i want to upgrade to latest openspec. this require ptp updates?"

### Goal

Upgrade the global OpenSpec CLI from the installed 1.13.0 to the latest, 2.4.1. Then update ptp so it keeps working.

- The package is `@fission-ai/openspec`. The command it installs is `openspec`.
- The unscoped `openspec` npm package is a different thing: an unrelated 0.0.0 placeholder.

The short answer to the question: yes, ptp needs one real update.

### Evidence

A trial ran on a scratch copy of `openspec/`. It ran `openspec validate <id> --strict` on ptp's 5 latest changes: 0107_01, 0107_02, 0107_03, 0108_01 and 0109_01.

- On 1.13.0, all 5 passed.
- On 2.4.1, all 5 failed. The only error was "Requirement text is very long (>500 characters)".

Why this happens:

- From 1.14.1, a requirement description over 500 characters gives a warning.
- `--strict` turns warnings into failures.
- The check now covers ADDED requirements in a change.
- From 2.1.1, it also flags a MODIFIED requirement that grows past 500 characters.

ptp treats `validate --strict` as a hard stop in these places:

- commands/plan.md:131
- commands/apply.md:51 and :62
- agents/ptp-apply.md:45 and :57
- agents/ptp-review.md:56
- commands/archive.md:46, :79 and :181
- skills/ptp-archive-and-deploy/SKILL.md:95
- skills/ptp-archive-and-merge-to-master/SKILL.md:96
- skills/ptp-backlog-continue/SKILL.md:342 and :520

Nothing in ptp limits how long a requirement can be. schemas/ptp-compact/schema.yaml:78-83 has no such rule.

### Planned changes

1. Add a length rule: "Keep each requirement under 500 characters. Put examples and edge cases in scenarios." Add it in three places:
   - schemas/ptp-compact/schema.yaml
   - its identical copy under openspec/schemas/ptp-compact
   - the plan-writing guidance: skills/ptp-writing-plans and commands/plan.md:127
2. Do the release work the project CLAUDE.md asks for:
   - bump the version in plugin.json and marketplace.json
   - add a row to the README changelog
   - optionally, note the 2.x minimum next to the prerequisite at README.md:13

### Already checked: works unchanged on 2.4.1

- Every CLI command and flag ptp uses:
  - `validate [id] --strict`
  - `archive <id> --yes [--skip-specs]` (commands/archive.md:80 and skills/ptp-archive-force/SKILL.md:56-57)
  - `list [--specs] [--json]`
  - `show`
  - `status --change --json`
  - `instructions --json`
  - `new change`
  - `init --tools none .` (skills/ptp-workspace-init/SKILL.md:45)
- The top-level keys of `status --json` and `list --json` are the same as before.
- `schema validate ptp-compact` reports the schema as valid.
- `init` creates `openspec/changes/archive/` and `openspec/specs/`, which is what workspace-init checks for (SKILL.md:52-54).
- scripts/ptp-openspec-version-check.js needs no change.
- 2.4.1 needs Node 22.12 or newer. The user has v24.19.0.

### Other notes

- In 2.4.1, `openspec archive --help` says the CLI spec merge is in maintenance mode. It is still supported. ptp uses it at commands/archive.md:80.
- The changelog was read with `gh api repos/Fission-AI/OpenSpec/contents/CHANGELOG.md`.

## Assumptions

- "Latest" means 2.4.1. It is installed with `npm install -g @fission-ai/openspec@latest`.
- ptp's `npx -y openspec …` calls use the global install. This is inferred from the matching version, not from the npm docs.
- ptp keeps the `--strict` check.
- No active change on branch epic-0109 is affected. Unarchived changes on other branches (0060, 0061, 0085, 0092, 0093) may fail validation if they have long requirements.
- Open question 1: how to fix the 500-character failures? The options are a length rule, dropping `--strict`, or pinning OpenSpec below 1.14.1. Assumed: add the length rule.
- Open question 2: should archived specs with long requirements be rewritten? Assumed: no rewrite.
  - `validate --all --strict` already fails 63 of 63 specs on 1.13.0, so the upgrade did not cause that.
  - 2.4.1 also warns "Purpose is still a placeholder".
  - It is unclear whether a MODIFIED delta that keeps a long requirement at the same length gets flagged.
- Open question 3: should `openspec update` be run inside the ptp repo? Assumed: no. Upgrade the CLI only.
  - In 2.0, `update` deletes the generated /opsx:* command files and moves skills to a shared .agents/skills/ folder.
  - ptp tracks .claude/commands/opsx/*.md. It also keeps copies in .claude/skills/openspec-* and .codex/skills/openspec-*, rebuilt by scripts/sync-openspec-skills.js:25-28.
  - Those copies are checked with `--check` in scripts/ptp-test.js:86-88 and .github/workflows/ptp-test.yml:18.
  - Nobody has tested whether `update` removes them.
- Open question 4: should ptp stop calling `npx -y openspec` without the scope? Without a global install, that call fetches the empty placeholder package. Assumed: out of scope, because the problem already exists and README.md:13 lists the global install as required.

## Source

Captured via /ptp:prompt-write on 2026-12-19.
