# Tasks — codex-model override token

- [x] Add an "Optional caller-side `codex-model:` override token" section to
  `skills/ptp-run-at-model/SKILL.md`, placed beside the `model:` section, documenting grammar
  `codex-model:<model>--<effort>`, the double-dash delimiter, and effort set `{minimal, low, medium,
  high}`; verify: `grep -n "codex-model:<model>--<effort>" skills/ptp-run-at-model/SKILL.md`.
  [prose-exempt: ptp-run-at-model callers]

- [x] In that section document the two-stage detect-then-validate: lowercase-prefix-only candidate,
  detection keyed on the prefix not on `--`, split on the last `--`, non-empty model segment,
  recognized-but-invalid refuses, at-most-one candidate; verify:
  `grep -n "recognized-but-invalid" skills/ptp-run-at-model/SKILL.md`.
  [prose-exempt: ptp-run-at-model callers]

- [x] In that section document resolution outcomes and strip-before-use ordering: a valid candidate
  replaces the Codex model/effort for that invocation only under `main=codex`, reading/writing no config;
  stripped before the command's argument grammar and branch guard; verify:
  `grep -n "strip" skills/ptp-run-at-model/SKILL.md`.
  [prose-exempt: ptp-run-at-model callers]

- [x] Update the existing "Interaction with `main=codex`" note under the `model:` section to add the
  symmetric statement that `codex-model:` has no effect when `main=claude`, and that only the token
  matching the resolved `main` takes effect; verify:
  `grep -n "no effect when .main=claude" skills/ptp-run-at-model/SKILL.md`.
  [prose-exempt: ptp-run-at-model callers]

- [x] Document the `codex-model:` switch in `README.md`'s "Per-invocation switches" section beside the
  `model:` and `fast:` entries; verify:
  `grep -n "codex-model:" README.md`.
  [prose-exempt: README readers]

- [x] Bump the plugin version from `0.13.1` to `0.14.0` in `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` (minor bump for a new feature); verify:
  `grep -c '"version": "0.14.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json`.
  [prose-exempt: plugin loader / marketplace]
  (Applied as `0.14.2`: siblings 0076_01/03 already took `0.14.0`/`0.14.1` — see design.md.)

- [x] Add a `README.md` Changelog table row for `0.14.0` describing the new `codex-model:` override
  token; verify: `grep -n "0.14.0" README.md`.
  [prose-exempt: README readers]
  (Applied as `0.14.2`, matching the plugin-version bump above.)

- [x] Final verification: run
  `npx -y openspec validate 0076_04_codex-model-override-token --strict` and
  `node scripts/ptp-compact-lint.js --workspace "E:\git\AlmogMaayan\ptp" --change 0076_04_codex-model-override-token --assume-contract=ptp-compact`
  (the `--assume-contract` flag is required, else the linter self-classifies legacy and skips); verify:
  both exit 0 and lint prints `summary: high=0 medium=0 low=0`.
