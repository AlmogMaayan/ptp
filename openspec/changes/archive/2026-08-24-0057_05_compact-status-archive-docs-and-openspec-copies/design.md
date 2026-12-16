# Design — 0057_05_compact-status-archive-docs-and-openspec-copies

## 1. Cross-slice ownership boundary

This slice is the last of the four compact-contract slices, so its only real design risk is
overlapping a sibling. One rule settles every ambiguous file:

> **Behavioural contracts for *writing* an artifact belong to 0057_03; contracts for *reviewing* one
> belong to 0057_04; everything that merely *consumes, reports, distributes, or documents* an
> artifact belongs to this slice.**

Consequences, stated once:

| Surface | Owner | Why |
|---|---|---|
| `commands/plan.md`, `brainstorm*.md`, `effort.md` | 0057_03 | writers |
| `commands/review-plan*.md`, `codex-review-plan*.md`, `skills/ptp-review-loop/SKILL.md` | 0057_04 | rubrics |
| `openspec/specs/run-at-model/spec.md` (the `…/effort/TLDR for plan` clause) | 0057_03 | states `/ptp:plan`'s required **outputs** |
| `openspec/specs/review-loop/spec.md` (TLDR in the fingerprint exclusion) | 0057_04 | a review-loop reader rule |
| `commands/status.md`, `archive.md`, `apply.md`, `plan-multiple.md`, `full*.md` | **this slice** | consumers |
| `skills/ptp-archive-and-deploy/SKILL.md` (its Phase A gate description only) | **this slice** | consumer of the archive gates |
| `agents/ptp-apply.md`, `agents/ptp-review.md` (their *file-loading lists* only) | **this slice** | consumers |
| `README.md`, `skills/ptp/SKILL.md` | **this slice** | documentation |
| `skills/openspec-*`, `.claude/skills/**`, `.codex/skills/**`, `scripts/` | **this slice** | the OpenSpec layer and its distribution |

The table records **ownership**, not a planned edit. `commands/full*.md` fall on this slice's side of
the boundary but need no change: they carry no `TLDR.md` reference and no per-phase artifact-loading
list, so no task touches them and the Impact list does not name them.

`openspec/specs/telemetry/spec.md`'s TLDR mention is a one-time instruction to the already-shipped
`0032_05` change. It is history, and the programme's own current-state-only rule exempts facts whose
only role is to record what a completed migration did. It stays.

The TLDR sweep (task 7.1) therefore runs against an **allow-list**, not against the whole tree:
`openspec/specs/run-at-model/spec.md`, `openspec/specs/review-loop/spec.md`,
`openspec/specs/telemetry/spec.md`, `commands/plan.md`, `commands/review-plan*.md`,
`commands/codex-review-plan.md`, `skills/ptp-review-loop/SKILL.md`, `openspec/changes/**`,
`openspec/superseded/**`, and `openspec/analysis/**`, plus the two surfaces this slice itself gives a
`TLDR.md` mention on purpose — `commands/archive.md` and `skills/ptp-archive-and-deploy/SKILL.md`,
whose tolerance statement (§3) has to name the artifact it promises never to require and never to
rewrite. Anything outside that list must be clean.

## 2. `/ptp:status` — the plan row without `design.md`

**Today.** The plan cell is done when `proposal.md` **and** `design.md` **and** `tasks.md` are present,
`specs/` is present when the change has behaviour deltas, and strict validate passes. A compact
mechanical change legitimately has no `design.md`, so it would render **incomplete** forever.

**New derivation.**

- Required for plan-done: `proposal.md`, `tasks.md`, `specs/` when the change has behaviour deltas,
  and a passing `npx -y openspec validate <id> --strict`.
- `design.md` is still **inspected** in Step B and still **disclosed** in the plan row's Signal/Notes
  cell — `design: present` or `design: absent (conditional)` — but its absence never lowers the cell
  and is never reported as a problem, exactly as `analysis.md`'s absence is neutral today.

**Invariants preserved.** The table keeps its nine rows in the spec'd order; no new row is added.
Every other cell's derivation, the Step E recommendation ladder, the stage-record tolerant read, and
the read-only guarantee are untouched. A change that *does* carry `design.md` renders identically to
today.

**Why not a tenth row.** The status spec pins the row set and its order in a requirement with its own
scenario. Adding a row changes that requirement, every renderer, and the scenario, to communicate a
fact that is neutral by construction. A Signal/Notes disclosure carries the same information at zero
contract cost.

## 3. Archive — tolerance made explicit, history left alone

The archive gates are, and remain, exactly three: tasks-complete, strict validation, and the
interactive review-clean confirmation at the resolved `review.minSeverity`. None of them is an
artifact-presence test, so archiving a change with no `design.md` and no `TLDR.md` already works. This
slice makes that explicit rather than leaving it as an accident, and adds the matching guarantee in
the other direction: an **older** change folder that still carries `TLDR.md` or a multi-line
`effort.md` archives unchanged, and the archive flow rewrites, trims, or reformats **no** artifact —
its only writes are the folder move, the spec sync, and `stages/archive.json`.

Stated as a normative pair so a future compaction pass cannot reinterpret "compact artifacts" as
licence to rewrite what is being archived.

## 4. Selective loading in the apply/review phases

| Consumer | Phase need | New reading order |
|---|---|---|
| `/ptp:apply` subagent, `agents/ptp-apply.md` | execute an ordered task list against a behaviour contract | `tasks.md` (order, source of truth) and `specs/**/spec.md` first; `design.md` only when present; `proposal.md` only when a task's intent is unclear |
| `agents/ptp-review.md` review phase | judge a diff against the contract | unchanged set, except `design.md` is read only when present |
| `commands/plan-multiple.md` monolith read | fold prior thinking into a split | `design.md` read only when present |

This changes **no** behaviour when every artifact exists — it only stops a phase from failing, warning,
or padding its prompt over an artifact the compact contract says need not exist. The rule is
deliberately expressed as *necessity and order*, not as a prohibition: nothing here forbids reading
`proposal.md`, and an implementer who needs intent still reads it.

## 5. The vendored OpenSpec skill copies

**Current state.** `skills/openspec-{propose,explore,apply-change,archive-change}/SKILL.md` is
duplicated by hand into `.claude/skills/` and `.codex/skills/`. Three of the four are content-identical
across the three locations; `openspec-apply-change` has already drifted — `skills/` carries a two-line
ptp agent-neutrality paragraph the two vendored copies lack. `.claude` and `.codex` are byte-identical
to each other.

**Mechanism.** `scripts/sync-openspec-skills.js`, dependency-free Node, resolving the repo root from
its own location so cwd does not matter.

- **Source**: every directory under `skills/` whose name starts with `openspec-`, copied recursively
  (today one `SKILL.md` each; recursion future-proofs a `references/` subdirectory).
- **Targets**: `.claude/skills/<name>/` and `.codex/skills/<name>/`.
- **Modes**: default = write; `--check` = verify and exit non-zero on any difference; `--help`.
- **Comparison and writing are LF-normalised.** Source content has `\r\n` collapsed to `\n` before
  both comparison and write. `skills/` is CRLF in the working tree while the copies are LF, so a
  byte-wise check would fail on a clean tree on Windows. `.gitattributes` already pins `scripts/*.js`
  to `eol=lf`, so the script itself ships correctly.
- **Pruning, two levels.** A file present in a target but absent from the source is deleted in write
  mode and reported as `extra` in check mode. A whole `openspec-*` **directory** present in a target
  with no source counterpart is swept the same way — the per-skill loop iterates the source list, so
  without a separate orphan sweep a skill deleted or renamed under `skills/` would linger in both
  targets forever.
- **Exit codes**: `0` success / no drift; `1` drift found in `--check`; `2` usage or I/O error.
- **Report**: one line per file with `synced` / `up-to-date` / `pruned` (write) or
  `ok` / `drift` / `missing` / `extra` (check), plus a one-line summary.
- **The source is never written.** The script has exactly one write direction.

**Rejected: a generated-file banner in each copy.** It would make a hand-edit self-announcing, but it
breaks byte-identity and forces the drift check to carry a strip rule that must stay in sync with the
banner. Exact copies keep both the check and its failure message unambiguous.

**The copies are untracked.** `.gitignore` ignores `/.claude/`, `/.codex/`, and `/openspec/` at the
repository root, and `git ls-files .claude` and `git ls-files .codex` are both empty: the vendored
copies are working-tree install artifacts, not committed files. Two consequences the plan depends on.
First, `--check` is green only on a tree where the copies have already been generated; on a **fresh
clone** the target roots do not exist and the check correctly reports every file as `missing` and
exits 1, which one write run repairs. That is the intended behaviour, not a defect, and the success
criterion is worded against a generated tree. Second, regenerating produces no commit, so a
drifted copy can never be caught by review of a diff — which is exactly why the `--check` command,
rather than a code-review habit, is the guarantee.

**Residual risk, accepted.** A hand-edit of a vendored copy is silent until `--check` runs. Nothing in
a plugin repo can install a pre-commit hook on a consumer's machine, so a check command plus a
documented single source is the strongest guarantee available. The check is cheap enough to be a
standing verification step for any change touching `skills/openspec-*`.

**Blast radius of the first regeneration.** The two vendored `openspec-apply-change` copies gain the
ptp agent-neutrality paragraph. That is the intended effect of single-sourcing: the paragraph is true
of the ptp distribution regardless of which loader reads the file.

## 6. The three OpenSpec skill rewrites

All three are edited **only** in `skills/`; the copies follow from the generator. Their behavioural
contract lands in the new `openspec-skills` capability, so each rewrite below has a requirement to
answer to.

- **`openspec-propose`** — replace the multi-bullet *Output* summary with a single result line (change
  name, path, next command). Artifact **content** rules stay where they belong: the CLI's
  `instructions` payload (`context` / `rules` / `template` / `instruction`), which is where 0057_02's
  compact schema lands. The skill keeps `applyRequires` as its completion test, so it never
  hard-codes which artifacts exist — a schema that drops `design` from `applyRequires` simply stops
  producing one.
- **`openspec-explore`** — invert the verbosity defaults: concise by default; a diagram only when it
  materially clarifies a relationship prose cannot; drop "Be brief" from the *What You Don't Have To
  Do* list; cut the long worked-transcript examples that consume most of the file. The exploration
  **stance** (curious, grounded, non-prescriptive, never implements, never auto-captures) is
  preserved — this is a verbosity change, not a capability change.
- **`openspec-apply-change`** — step 4 becomes a selective read over the CLI's `contextFiles`: specs
  and tasks first, design only when the CLI listed it and it exists, proposal only when a task's
  intent is unclear. The schema-agnostic rule ("use `contextFiles` from CLI output, don't assume file
  names") is preserved: the selectivity is an ordering and necessity rule over whatever the CLI
  returned, and for a non-`spec-driven` schema every listed file is still read.

## 7. Verification strategy

There is no test runner in this repository (no `package.json`), so every task verifies with a shell
command that either exits 0 or produces a grep-checkable string:

- the generator's own `--check` (including a deliberately-drifted run that must exit non-zero);
- targeted `grep` assertions for removed and added phrases;
- `npx -y openspec validate <id> --strict`;
- normalised `diff` between each source skill and both of its copies.
