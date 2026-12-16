# Brainstorm — 0057_02_compact-artifact-contract-and-schema

Autonomous brainstorm (`superpowers:brainstorming` invoked from `/ptp:plan`). No user questions were
asked; every ambiguity is resolved below under **Assumptions**.

## Problem

`openspec/analysis/ptp-token-reduction.md` measures ~1.42M words across PTP's recurring planning
artifacts and attributes the excess to *structural duplication*: three artifacts explain the same
decision, `TLDR.md` is human-only, `effort.md` carries hundreds of words behind a one-token payload,
`design.md` is unconditional, and review fixes append corrections instead of replacing obsolete text.
Nothing in the repository states, in one place, **which artifact owns which fact**. Every writer,
reader, and rubric re-derives that from its own prose, so word limits alone would be regenerated away.

This slice defines that missing owner-of-facts document, forks OpenSpec's `spec-driven` schema into a
project-local compact schema, and adds a deterministic compactness linter — **definition only**. No
writer, reader, or rubric changes behavior here; that is `0057_03` / `0057_04`.

## Context explored

- `openspec/config.yaml` → `schema: spec-driven`. OpenSpec 1.3.1 resolves project-local schemas from
  `<repo>/openspec/schemas/<name>/schema.yaml` first, then the user dir, then the package
  (`dist/core/artifact-graph/resolver.js`). `openspec schema fork|validate|which` exist.
- **`/openspec/`, `/.claude/`, `/.codex/` are all gitignored** (`.gitignore` lines 22–24; `git ls-files
  openspec` returns 0 files). Anything under `openspec/` is local-only: never committed, never reviewed,
  never shipped to a consumer repo that installs the ptp plugin.
- `openspec/specs/effort-rubric/spec.md` currently *requires* `effort.md` to be line 1 `{model}.{effort}`,
  line 2 empty, lines 3+ justification — the direct opposite of the compact "exactly one line" rule.
- `openspec/specs/tasks-authoring/spec.md` owns the banned-manual-task vocabulary and states the rule is
  "never a match against banned substrings"; `openspec/specs/manual-task-rubric/spec.md` requires the
  review check to be an **executor test**, not a word list.
- `openspec/specs/workflow-packaging/spec.md` already pins `scripts/*.js` to `text eol=lf` and already
  extends the cache self-heal glob to `scripts/*.js`, so a new helper script needs no packaging delta.
- `scripts/ptp-telemetry-analyze.js` establishes the repo convention: a skill owns the methodology, the
  script is "its one executable copy… one change, never two."

## Options considered

**A. Contract lives only in the forked OpenSpec schema.** Cheapest, and it is where OpenSpec presents
instructions to a writing agent. Rejected: `openspec/` is gitignored, so the contract would not ship
with the plugin, could not be cited by `commands/` or `skills/`, and would not exist at all in a
consumer repo. It would also be invisible to code review and to `/ptp:deploy`.

**B. Contract as a new per-change prose artifact.** Rejected outright by the analysis ("Prefer a schema
name/version over another prose artifact") — it adds words to every change in order to save words.

**C (chosen). One shipped skill is normative; the schema fork is its OpenSpec-facing projection; the
linter is its one executable copy.** `skills/ptp-artifact-contract/SKILL.md` (tracked, shipped) owns the
ownership table, the rules and the version. `schemas/ptp-compact/` (tracked, shipped) is the canonical
schema source, copied into the gitignored `openspec/schemas/ptp-compact/` for local use.
`scripts/ptp-compact-lint.js` is the deterministic executable copy. Three surfaces, one owner, edited as
one change — exactly the `ptp-telemetry` / `ptp-telemetry-analyze` precedent already in the repo.

## Decision

Adopt **C**. Concretely:

1. **Ownership table** for nine artifacts (brainstorm, proposal, spec deltas, design, tasks, effort, TLDR,
   prd, analysis), each with *owns* / *must not contain* / *soft word budget*. Budgets are soft: exceeding
   one requires an explicit written justification, never truncation.
2. **No-TLDR rule**, **exactly-one-line `effort.md`** (`^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$`),
   **conditional `design.md`**.
3. **Current-state-only update policy**, including the defect rule: an artifact holding both an obsolete
   statement and its correction is defective *even when the latest statement is correct*.
4. **Contract version** = the pair (schema name, schema `version` integer). A change records its creating
   contract in OpenSpec's own `.openspec.yaml` (`schema: ptp-compact`). A change with no `.openspec.yaml`,
   or with `schema: spec-driven`, is a **legacy** change and is read under the pre-existing contract. A
   breaking contract change takes a **new schema name**; a compatible one bumps the integer.
5. **Schema fork** preserves everything OpenSpec requires: the four-artifact graph and its `requires` edges,
   the canonical `## Why` / `## What Changes` / `## Capabilities` / `## Impact` headings and capability
   mapping, the spec-delta grammar (operation header, `### Requirement:` with SHALL/MUST, `#### Scenario:`,
   WHEN/THEN), and `- [ ] N.M` checkbox syntax with `apply.tracks: tasks.md`.
6. **Linter** `scripts/ptp-compact-lint.js`: standalone, reporting-only, nine fixed finding codes, text and
   `--format=json` output, exit 0 whenever it produced a report. Wired into nothing.

## Assumptions (autonomous mode)

- **A1.** The compact schema is *installed but dormant*: `openspec/config.yaml` keeps `schema: spec-driven`
  in this slice, because flipping it would change what `openspec instructions` / `openspec templates`
  return — a writer behavior change owned by `0057_03`.
- **A2.** `prd.md`'s soft budget is **1200 words**. The analysis gives budgets for every other artifact but
  not for the PRD; 1200 is set here as the contract's number so the table has no hole, and is the value the
  linter implements.
- **A3.** `tasks.md`'s budget is **600 words** alongside the analysis's "5–15 concise checkboxes"; a change
  outside that checkbox range is reported as a budget finding, not as a hard failure.
- **A4.** The linter's manual-task check is a **phrase signal only**, severity `low`, carrying the exact
  vocabulary `tasks-authoring` publishes and a message naming the executor test as the real rule. It does
  not restate, replace, or compete with `manual-task-rubric`'s semantic check, and a clean linter run is
  explicitly not evidence of compliance.
- **A5.** Requirement-to-task coverage is computed by deterministic distinctive-token overlap between each
  `### Requirement:` heading and the task lines. It is deterministic (same input → same output) but
  heuristic; because the linter only reports, a false positive costs a reader one glance.
- **A6.** The `effort.md` one-line rule and `effort-rubric`'s existing multi-line output contract genuinely
  contradict each other. This slice resolves that by **version gating** only: the one-line rule binds
  changes created under `ptp-compact`, `effort-rubric` continues to bind legacy changes unchanged, and
  amending `effort-rubric` is left to `0057_03`. Nothing in this slice makes any writer emit either shape.
- **A7.** Word counting excludes fenced code blocks and HTML comments, counts whitespace-separated tokens
  in what remains, and honours a `<!-- budget-exception: <reason> -->` marker with a non-empty reason.

## Success criteria

- One file states the ownership table, and the schema and the linter contain no rule that file does not
  state.
- `npx -y openspec schema validate ptp-compact` passes, and the fork's artifact ids, `requires` edges and
  `apply` block are identical to `spec-driven`'s.
- The linter reports all nine finding classes on a non-compliant fixture and reports none on a compliant
  fixture.
- `git diff` touches no `commands/**`, no writer/reader/rubric skill, and no existing spec other than the
  two new capabilities — the dormancy claim is mechanically checkable.
