# Tasks — 0057_02_compact-artifact-contract-and-schema

All paths are relative to the repository root `E:\git\AlmogMaayan\ptp`. `design.md` §2–§7 carries every
table, regex, and heading list referenced below verbatim — transcribe from there rather than
re-deriving. Run every shell command below from the repository root **in Git Bash** (the POSIX shell
available in this environment) — `rm -rf`, `cp -r`, `mkdir -p`, `find`, `diff`, `sort -z`, and
`xargs -0` are used as written and have no PowerShell equivalents in that form. `$TMP` below means a scratch directory
created once outside the repository and outside `openspec/` — set it with
`TMP=$(cygpath -m "$(mktemp -d)")` before the first task that uses it, and reuse
that one value for the rest of the run. The `cygpath -m` conversion is required, not cosmetic: a bare
`mktemp -d` yields a POSIX path such as `/tmp/tmp.XXXX`, which native Windows `node` resolves against
the current drive root and fails to find whenever the path is embedded in JavaScript source rather
than passed as a shell argument. Set `$TMP` and take task 4.4's `$TMP/specs-before.txt` manifest
**before task 1.1**, since that manifest must predate the first edit of this change.

## 1. The contract owner

- [x] 1.1 Create `skills/ptp-artifact-contract/SKILL.md` with YAML frontmatter (`name:
  ptp-artifact-contract`, a 10–25 word `description` that routes on "compact artifact contract /
  artifact ownership / current-state-only") and a body containing, in order: a one-paragraph statement
  that this file is the single normative owner of the contract and that the OpenSpec schema fork and
  the compactness linter are derived surfaces that add no rule and lose on conflict; the **ownership
  table** transcribed from `design.md` §2 (nine rows, three columns, budgets included) together with
  §2's sentence that exact contracts, security invariants, migrations, concurrency rules, and complex
  state machines may legitimately need more space and that the control is "no duplicate information,"
  not "delete necessary information"; **all nine shape
  rules** from `design.md` §3 — the last two being the compact-specific constraints §6's target shapes
  carry (`## Why` is 1–3 sentences; each checkbox names its automated check in the line), so the
  schema instructions project them rather than introduce them — including the 60-word checkbox limit and the
  `<!-- budget-exception: <reason> -->` form of a budget justification, so neither is a rule only the
  linter states, and the word definition and the requirement-coverage rule, so the linter's
  tokenization in §7.1 and its heading pairs in §7.2 are heuristics for owner-stated rules rather than
  rules of their own; the **current-state-only policy** from `design.md` §4 including the
  defect rule; and the **version** section from `design.md` §5 including the legacy-interpretation rule
  and the explicit `effort-rubric` boundary. Do **not** name `scripts/ptp-compact-lint.js` anywhere in
  this file — the reference is one-way, script → skill (task 4.2 asserts it).
  Verify: nine separate fixed-string row assertions succeed, one per artifact — for each of
  `brainstorm.md`, `proposal.md`, `specs/**/spec.md`, `design.md`, `tasks.md`, `effort.md`, `TLDR.md`,
  `prd.md`, and `analysis.md`, `` rg -Fq '| `<artifact>` |' skills/ptp-artifact-contract/SKILL.md ``
  exits 0 (a line count over the nine names is not enough: repeated mentions of one filename can
  reach nine while a row is missing). And `rg -q '\^\(haiku\|sonnet\|opus\)\\\.\(low\|medium\|high\|xhigh\)\$' skills/ptp-artifact-contract/SKILL.md`
  succeeds.
- [x] 1.2 Verify the defect rule and the version rule are present:
  `rg -q "obsolete statement and its correction" skills/ptp-artifact-contract/SKILL.md` and
  `rg -q "ptp-compact" skills/ptp-artifact-contract/SKILL.md` and
  `rg -q "\.openspec\.yaml" skills/ptp-artifact-contract/SKILL.md` all succeed, and
  `rg -q "ptp-compact-lint" skills/ptp-artifact-contract/SKILL.md` **fails** (exit 1).

## 2. The schema fork

- [x] 2.1 Produce the pristine fork and its baseline without depending on any global install:
  `npx -y openspec schema fork spec-driven ptp-compact` and
  `npx -y openspec schema fork spec-driven spec-driven-baseline` (both land under
  `openspec/schemas/`). Copy the first into the tracked source position —
  `mkdir -p schemas && cp -r openspec/schemas/ptp-compact schemas/ptp-compact` — then edit
  `schemas/ptp-compact/schema.yaml` only in `name` (→ `ptp-compact`), `version` (→ `1`),
  `description`, and each artifact's `instruction` body. Each
  instruction states the artifact's owned facts, its must-not-contain list, and its soft budget from
  `design.md` §2, shows the applicable target shape from `design.md` §6 where one exists — §6 gives
  compact shapes for `proposal`, `design`, and `tasks`; the `specs` instruction has no compact shape
  and instead preserves `spec-driven`'s delta grammar unchanged — states the current-state-only policy from
  `design.md` §4 (replace obsolete text in place; append no history or amendment section), and cites
  `skills/ptp-artifact-contract/SKILL.md` as the owner.
  Verify: each of the four artifact `instruction` bodies contains a reference to the current-state-only
  policy — assert that `schemas/ptp-compact/schema.yaml` matches `current-state` (or the policy's own
  wording) at least four times, once inside each artifact's instruction block. Leave `artifacts[].id`, `generates`,
  `template`, `requires`, and the whole `apply` block byte-identical to `spec-driven`'s.
- [x] 2.2 Create `schemas/ptp-compact/templates/proposal.md`, `spec.md`, `design.md`, and `tasks.md`
  from the compact shapes in `design.md` §6, keeping the canonical proposal headings, the delta grammar
  (operation header, `### Requirement:` with SHALL, `#### Scenario:` at four hashes with `- **WHEN**` /
  `- **THEN**`), and `- [ ] N.M` checkboxes under `## N.` headings. The design template opens with the
  conditionality rule and the sentence that an absent `design.md` is the correct output when no trigger
  fires. The `specs` artifact's instruction keeps all four delta operation names — `ADDED`,
  `MODIFIED`, `REMOVED`, `RENAMED` — and keeps `spec-driven`'s capability-to-spec-file mapping (a new
  proposal capability `<name>` maps to `specs/<name>/spec.md`; a modified capability reuses the
  existing `openspec/specs/<capability>/` folder name).
  Verify: `rg -q "ADDED" schemas/ptp-compact/schema.yaml`, and the same for `MODIFIED`, `REMOVED`, and
  `RENAMED`, all succeed; and `rg -q "specs/<name>/spec.md" schemas/ptp-compact/schema.yaml` and
  `rg -q "specs/<capability>/spec.md" schemas/ptp-compact/schema.yaml` both succeed.
- [x] 2.3 Re-install the edited fork over the resolution path:
  `rm -rf openspec/schemas/ptp-compact && cp -r schemas/ptp-compact openspec/schemas/ptp-compact`.
  Verify: `diff -r schemas/ptp-compact openspec/schemas/ptp-compact` prints nothing and exits 0, and
  `npx -y openspec schema which ptp-compact` reports it resolving from the project.
- [x] 2.4 Verify the fork loads and validates: `npx -y openspec schema validate ptp-compact` exits 0,
  and `npx -y openspec schemas` lists `ptp-compact`.
- [x] 2.5 Assert artifact-graph parity against the pristine baseline from task 2.1 with a
  dependency-free scratch node script (write it under the scratch directory, never into the repo): for
  each of `openspec/schemas/ptp-compact/schema.yaml` and
  `openspec/schemas/spec-driven-baseline/schema.yaml`, read the file, delete every block whose key
  line matches `instruction: >` **or** `instruction: |` (from that line through the last following
  line indented deeper than it — in OpenSpec 1.3.1 the four artifact instructions are folded `>`
  blocks and only `apply`'s is a literal `|` block, so matching one style alone would leave the
  edited bodies in and guarantee a false mismatch) and every
  `description:` line, and drop the top-level `name:` and `version:` lines; the two remaining texts —
  which are exactly the artifact `id`/`generates`/`template`/`requires` entries and the `apply` block's
  `requires`/`tracks` — must be identical. The same script SHALL additionally compare the `apply:`
  block's `instruction` body between the two files byte for byte, since task 2.1 leaves the whole
  `apply` block untouched; it prints `OK` and exits 0 only when both comparisons hold. Then remove the
  baseline: `rm -rf openspec/schemas/spec-driven-baseline`.
- [x] 2.6 Assert the fork is dormant: `rg -q "^schema: spec-driven" openspec/config.yaml` succeeds,
  `find openspec/changes -name .openspec.yaml` prints nothing, and
  `ls openspec/schemas` lists only `ptp-compact`.

## 3. The linter

- [x] 3.1 Create `scripts/ptp-compact-lint.js` — `#!/usr/bin/env node`, `'use strict'`, CommonJS, no
  dependencies, following `scripts/ptp-telemetry-analyze.js`'s header convention (name
  `skills/ptp-artifact-contract/SKILL.md` as the normative owner and state the one-executable-copy
  rule). Implement the CLI, the contract gate, the nine checks, the word counting and budget exception,
  and both output formats exactly as `design.md` §7–§7.5 specifies, including the fixed finding order
  and the exit-code rule (0 whenever a report was produced, 2 only for usage/IO errors).
  The script SHALL NOT require `child_process` or run any subprocess, so the spec's "runs no git
  command" prohibition holds by construction.
  Verify: `node --check scripts/ptp-compact-lint.js` exits 0; `node scripts/ptp-compact-lint.js` with
  no arguments exits 2; and
  `rg -q "child_process|execSync|spawnSync|execFileSync" scripts/ptp-compact-lint.js` **fails**
  (exit 1).
- [x] 3.2 Build the fixtures under a scratch directory (never inside `openspec/changes`): create
  `$TMP/ptp-lint-fixtures/{bad,good,legacy,exception}/` where each holds a change directory. `bad`
  carries `.openspec.yaml` with `schema: ptp-compact`, a `TLDR.md`, a three-line `effort.md`, a
  `design.md` whose only heading is `## Context` — no heading naming a category `design.md` owns, so it
  fires `DESIGN_EMPTY`; it must **not** carry an alternatives section, which `design.md` legitimately
  owns — a `proposal.md` containing `## Amendment` and `## Alternatives considered` (the latter being
  what fires `DUPLICATE_OWNERSHIP`, since `brainstorm.md` owns that heading), a
  `tasks.md` with two checkboxes — one a 90-word rationale paragraph, one reading "manually verify the
  banner renders", neither sharing two distinctive tokens with the requirement below nor containing
  the string `demo` — and `specs/demo/spec.md` with a `### Requirement:` no task mentions, plus a
  `proposal.md` padded past 400 words with no budget-exception marker. `good` carries `.openspec.yaml`, a one-line `effort.md`
  (`sonnet.medium`), no `TLDR.md`, no `design.md`, a `proposal.md` under budget, a `tasks.md` with six
  short checkboxes, and a `specs/demo/spec.md` whose requirement's distinctive tokens appear in a task
  line. `legacy` is `bad` without `.openspec.yaml`. `exception` is `good` with an over-budget
  `proposal.md` carrying `<!-- budget-exception: exact wire protocol -->`.
- [x] 3.3 Verify every code fires: run
  `node scripts/ptp-compact-lint.js --path $TMP/ptp-lint-fixtures/bad --format=json > $TMP/bad.json`;
  assert exit 0 and that each of `TLDR_PRESENT`, `EFFORT_FORMAT`, `HISTORY_SECTION`,
  `REQUIREMENT_UNCOVERED`, `DUPLICATE_OWNERSHIP`, `TASK_RATIONALE_HEAVY`, `DESIGN_EMPTY`,
  `TASK_MANUAL_PHRASE`, and `BUDGET_OVERRUN` appears at least once in `$TMP/bad.json`.
- [x] 3.4 Verify a clean run: `node scripts/ptp-compact-lint.js --path $TMP/ptp-lint-fixtures/good
  --format=json > $TMP/good.json` exits 0 and its `findings` array is empty
  (`node -e "const j=require(process.argv[1]); process.exit(j.findings.length===0?0:1)" "$TMP/good.json"`
  — pass the path as an argument rather than interpolating it into the source).
- [x] 3.5 Verify the contract gate: the `legacy` fixture reports `skipped` with an empty `findings`
  array and exit 0; the same fixture with `--assume-contract=ptp-compact` reports `"assumed": true`,
  exits 0, and emits both `TLDR_PRESENT` and `EFFORT_FORMAT`; and a copy of the `good` fixture whose
  `.openspec.yaml` reads `schema: ptp-compact-v2` exits **2** with a message naming that schema, emits
  no findings, and is not reported as legacy — while the same copy with `--assume-contract=ptp-compact`
  exits 0 and reports `"assumed": true`.
- [x] 3.6 Verify the budget exception: the `exception` fixture emits no `BUDGET_OVERRUN` finding for
  `proposal.md`, and its `notes` array holds one entry naming `proposal.md` and the reason
  `exact wire protocol`, with no `code` and no `severity` key on that entry and the per-severity
  `summary` unchanged by it.
- [x] 3.7 Verify the error path and determinism: `node scripts/ptp-compact-lint.js --change
  definitely-not-a-change` exits 2; two consecutive `--format=text` runs over the `bad` fixture, piped
  to two files, are byte-identical under `diff`; and a recursive checksum of
  `$TMP/ptp-lint-fixtures` taken before and after the run — e.g.
  `find $TMP/ptp-lint-fixtures -type f -print0 | sort -z | xargs -0 sha256sum` — is unchanged, showing
  the linter modified nothing. (Use the checksum, not `git status`: the fixtures live outside the
  repository work tree, where `git status` refuses the pathspec.)
- [x] 3.8 Verify the manual-phrase subordination text: the `TASK_MANUAL_PHRASE` message in
  `$TMP/bad.json` contains both `executor test` and `not evidence of compliance`, and
  `rg -q "tasks-authoring" scripts/ptp-compact-lint.js` succeeds.
- [x] 3.9 Verify the shipped script inherits the repository's line-ending protection:
  `git check-attr eol -- scripts/ptp-compact-lint.js` reports `eol: lf`.

## 4. Consistency and dormancy

- [x] 4.1 Assert the three surfaces agree on every budget number: each of `400`, `800`, `600`, `1200`,
  `60`, `5`, and `15` appears in `skills/ptp-artifact-contract/SKILL.md` and in
  `scripts/ptp-compact-lint.js`, and the three budgets belonging to artifacts the schema actually has
  (`400` for `proposal`, `800` for `design`, `600` for `tasks`) appear in
  `schemas/ptp-compact/schema.yaml`. `1200` is deliberately **not** required there: the schema has no
  `prd` artifact, so the PRD budget's agreement is between `SKILL.md` and the linter only. Presence alone is not agreement: assert the **pairing** too —
  in each of the three surfaces the line (or schema instruction) that carries a budget names the
  artifact it belongs to, so `proposal`→`400`, `design`→`800`, `tasks`→`600`, `prd`→`1200`, the
  per-checkbox limit→`60`, and the checkbox range→`5`/`15` each hold on the same line in every surface
  that states them — the schema being exempt from `prd`→`1200` for the reason above. A scratch script that extracts `(name, number)` pairs per surface and compares the
  resulting sets is the intended form; fail the task if any number is missing from a surface or is
  paired with a different artifact in two surfaces.
  Also assert the contract version agrees: the integer on `schemas/ptp-compact/schema.yaml`'s
  top-level `version:` line equals the `contractVersion` constant `scripts/ptp-compact-lint.js`
  emits — compare the value parsed out of the schema line against the `contractVersion` in
  `$TMP/bad.json`, and fail if they differ.
- [x] 4.2 Assert the linter is wired into nothing:
  `rg -l "ptp-compact-lint" commands skills agents workflows` returns no matches (exit 1).
- [x] 4.3 Assert dormancy of the runtime surfaces: `git status --porcelain commands agents workflows`
  prints nothing, and `git status --porcelain --untracked-files=all` — run **without a pathspec**, so a
  root-level file such as `.gitignore`, `.gitattributes`, or `.claude-plugin/plugin.json` cannot slip
  past a directory-scoped check — lists only paths beginning with `skills/ptp-artifact-contract/`,
  `scripts/ptp-compact-lint.js`, or `schemas/ptp-compact/`. `--untracked-files=all` is required, since
  the default collapses a new untracked directory to `?? schemas/` and would neither show the expected
  paths nor reveal a stray file beneath it. Also assert the listing includes
  `schemas/ptp-compact/schema.yaml` and all four `schemas/ptp-compact/templates/*.md`. `openspec/` is
  gitignored and therefore invisible here; task 4.4 covers it.
- [x] 4.4 Assert no existing spec capability was modified. `git status` cannot see this — `/openspec/`
  is gitignored, so `openspec/specs/` holds no tracked file — so use a checksum manifest instead:
  before the first edit of this change, record
  `find openspec/specs -type f -print0 | sort -z | xargs -0 sha256sum > $TMP/specs-before.txt`;
  after every edit is in place, regenerate it into `$TMP/specs-after.txt` and require
  `diff $TMP/specs-before.txt $TMP/specs-after.txt` to print nothing and exit 0. This is the covering
  check for the requirement that `effort-rubric`, `tasks-authoring`, `manual-task-rubric`, and every
  other existing capability are untouched.

## 5. Verification

- [x] 5.1 Run `npx -y openspec validate 0057_02_compact-artifact-contract-and-schema --strict` and
  confirm it exits 0.
- [x] 5.2 Re-run the checks that map to `proposal.md > Success criteria` in one pass — tasks 2.4, 2.5,
  2.3 (its `diff -r schemas/ptp-compact openspec/schemas/ptp-compact`, the only check that the tracked
  source and the installed copy have not diverged), 2.6, 3.3, 3.4, 3.5, 3.7, 4.1, 4.2, 4.3, 4.4, and
  5.1 — and confirm every one still passes after all edits
  are in place. Task 2.5 needs its baseline back: re-run
  `npx -y openspec schema fork spec-driven spec-driven-baseline` immediately before re-running 2.5's
  parity script, and `rm -rf openspec/schemas/spec-driven-baseline` immediately after it, so 2.6's
  `ls openspec/schemas` check still sees only `ptp-compact`.
