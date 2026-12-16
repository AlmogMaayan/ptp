# Design — 0057_06 prompt and Codex payload compaction

## Position in the epic

This is the last B1 slice. It applies on top of 0057_01–05 and holds one hard boundary: it may
**delete, move, or shorten** text, and it may change normative behavior only for the two contracts it
owns — the prompt-surface budgets and the closed-book Codex payload composition. Every writer, reader,
rubric, docs, and OpenSpec-copy policy decided by 02–05 is consumed as-is. Where this slice finds a
policy stated in two files, it deletes the copy and leaves the owner untouched; it never merges two
statements into a third wording.

## Capability mapping and why nothing existing is modified

| Concern | Owner after this slice |
|---|---|
| Prompt-surface budgets, single-owner index, agent prompt scope | **new** `prompt-compaction` |
| Closed-book Codex payload composition (which artifacts, which iteration) | **new** `prompt-compaction` |
| B1 measurement record | **new** `prompt-compaction` |
| `codex.mode` resolution, flag-append rule | `codex-mode` (unchanged) |
| Inlined `review.minSeverity` literal, verdict partition | `review-severity` (unchanged) |
| Banned-manual-task audit instruction inside the prompt | `manual-task-rubric` (unchanged) |
| Iteration cap, convergence, stage markers, fingerprints | `review-loop` (unchanged) |
| README catalog and quick-reference | `plugin-docs`, edited by slice 0057_05 (unchanged here) |

A `MODIFIED` delta against `codex-mode` was considered and rejected: it owns *how Codex is invoked*,
not *what the prompt contains*, so restating a payload rule there would create exactly the duplicate
ownership this slice removes. `plugin-docs` is likewise untouched: 0057_05 owns the README's
catalog text, and a catalog edit here would collide with that slice. The README **catalog** check in
this slice is verification only — it reports drift, it does not fix it. The one permitted README edit is
re-pointing a `path:line` citation the sectioning split invalidated (protocol step 6, task 5.4), which
is a correction of this slice's own change rather than a catalog rewrite.

## Definitions the checker encodes

**Description.** The value of the frontmatter `description:` key, read from the YAML block delimited by
the first two `---` lines. Word count is whitespace-separated tokens after stripping surrounding
quotes. A multi-line or block-scalar value is joined before counting. A file with no frontmatter or no
`description:` key counts as zero words and is a violation that no allowlist entry can waive — only the
25-word `description-max` ceiling is exemptible.

**Ordinary command.** A `commands/<name>.md` whose owner is a **skill** — either the conventional
`skills/ptp-<name>/` directory, or a `skills/<other>/SKILL.md` named as its owner in the `ptp` router's
command table. A command with no owning skill maps to **itself** and is an owner
command, not an ordinary one. A
non-conventional owner declares itself: a `SKILL.md` that owns a command whose directory is not
`skills/ptp-<name>/` carries the canonical line `Owns command: /ptp:<name>`. The checker reverse-scans
every `SKILL.md` for those declarations and cross-checks them against the map — a command that some
skill declares may not map to itself, a command whose owner is set by an explicit, non-conventional mapping is rejected when
that skill carries no declaration (a conventional `skills/ptp-<name>/` owner needs none),
and two skills declaring the same command is an error. That is what stops a hand-resolved map from
inventing or missing an owner unchallenged. Everything else is an
*owner command* and must appear in the checker's exemption allowlist with a one-line reason. Every
allowlist entry is `{ file, rule, reason }` and suppresses **only** the named rule for that file, so a
description exemption can never silently suppress a body budget. The description budget is split into
two rules for exactly this reason: `description-present` (a description exists, is a routing sentence,
and is at least 10 words) is **never** exemptible, and `description-max` (the 25-word ceiling) is the
only description rule an allowlist entry may waive.

**Owning-skill invocation reference.** The single canonical line
`Invoke the `<owner-skill>` skill (`skills/<owner-skill>/SKILL.md`).` — one backticked skill name
followed by its parenthesised `skills/<name>/SKILL.md` path. The checker counts lines matching that
shape; an ordinary command must carry exactly one, and that one must name the owner the command → owner
map assigns it.

**Ordinary command body schema.** A closed shape the checker enforces: exactly three top-level
sections, in order — `## Arguments`, `## Owner`, `## Report` — and no other top-level heading. Any
fourth section is a violation, which is what makes "only argument parsing, one invocation, and a
terminal report" mechanical rather than a matter of judgement.

**Agent prompt schema.** Also closed: `agents/ptp-apply.md` carries exactly `## Inputs`, `## Task`,
`## Return`; `agents/ptp-review.md` carries exactly `## Inputs`, `## Scope`, `## Task`, `## Return`.
Any other top-level heading — an orchestration narrative, a restated loop contract — is a violation by
shape, independent of its wording.

**Body word count.** Words in the file after the closing frontmatter `---`, so a budget cannot be
gamed by moving prose into frontmatter (the description budget catches that separately).

**Missing router index.** The checker lands before the `ptp` router is rewritten, so on the untouched
tree the router's command table and policy index do not exist yet. An absent or unparseable command
table means no command can be classified through it: the checker falls back to the
`skills/ptp-<name>/` directory test alone, and an absent or unparseable policy index is reported as a
single named violation. Neither case aborts the run or throws — the checker still evaluates every
other budget and still exits non-zero.

**Oversized skill.** A `skills/*/SKILL.md` whose body exceeds 10,000 words. The threshold is the
analysis' own phrasing — "avoid a 10,000–23,000-word skill being the entry point for a narrow action"
(`openspec/analysis/ptp-token-reduction.md:225`) — and selects exactly six files today:
`ptp-telemetry` (23,458), `ptp-backlog` (21,256), `ptp-backlog-write` (19,560),
`ptp-github-projects-gh` (13,112), `ptp-review-loop` (12,452), `ptp-backlog-run` (11,617).

## The seven policy owners

The owner of each indexed policy is fixed here, not chosen at apply time, so a duplicate copy can never
be selected as the owner and the real owner deleted:

| Policy | Owner |
|---|---|
| model/effort rubric | `commands/effort.md` |
| review severity behavior | `skills/ptp-review-loop/SKILL.md` |
| branch safety | `skills/ptp-branch-guard/SKILL.md` |
| model dispatch | `skills/ptp-run-at-model/SKILL.md` |
| terminal states | `skills/ptp-review-loop/SKILL.md` |
| Codex mode resolution | `skills/ptp-codex-mode/SKILL.md` |
| selector grammar | `skills/ptp-change-selector/SKILL.md` |

Task 3.0b reproduces this table; it does not re-derive it. If applying the change shows one of these
files is not in fact the owner, that is a planning correction — record it and stop, rather than
silently promoting a copy.

**Owning a policy and carrying its heading are two different things, and only one of the seven does
both today.** The heading-uniqueness mechanism requires each owner to carry the policy's canonical name
as an actual `##`/`###` heading, and on the current tree only `skills/ptp-review-loop/SKILL.md`'s
`## Terminal states` matches. The other six owners state their policy under a differently-named heading
(`commands/effort.md` carries the model/effort rubric under `## Steps` and `## Fix mode`;
`skills/ptp-codex-mode/SKILL.md` carries mode resolution under `## Resolution`; and so on), and
`commands/effort.md` is the sharp case — the only `## Model + effort rubric` heading in the tree belongs
to `commands/plan.md`, the duplicate this slice deletes. Task 3.0b therefore **establishes** the heading
in each owner that lacks it, as a heading-only edit that rewords no normative sentence, before the
index that names it is published. Without that step tasks 3.0b, 3.3 and 4.2 would each verify against a
heading that does not exist.

## Budget table

| Surface | Budget | Rationale |
|---|---|---|
| each `description` in `commands/`, `skills/`, `agents/` | 10–25 words | routing sentence; floor keeps it useful |
| all `skills/*/SKILL.md` descriptions | ≤ 800 words total | the analysis' explicit target (line 223) |
| all `commands/*.md` descriptions | ≤ 900 words total | 56 files × ~16 words; 60% cut from 2,255 |
| ordinary command body | ≤ 300 words | analysis "Prompt and skill changes" item 1 |
| `skills/ptp/SKILL.md` body | ≤ 600 words | router + two index tables |
| any `skills/*/SKILL.md` body | ≤ 10,000 words | entry-point ceiling |
| `agents/ptp-apply.md`, `agents/ptp-review.md` | ≤ 1,500 words each | task-specific prompt, no orchestration history |

### Resolving the "under 800 words total" contradiction

The slice brief asks for the combined skill + command description inventory "under about 800 words".
With 99 description-bearing files and a 10-word floor the arithmetic minimum is 990 words, so the
combined target is unreachable without abandoning the floor. The source analysis states the 800-word
target for the **skill** inventory only. This design therefore keeps 800 for skills, adds a separate
900-word ceiling for commands, and records the combined outcome (≤1,700 vs. 7,186 today, a 76%
reduction) as the reported result. The contradiction is resolved in favour of the source analysis and
of the 10-word floor, which is what protects routing quality.

## Sectioning protocol (verbatim move)

For each oversized skill:

1. Capture the pre-edit file **from the working tree** (`cp skills/<name>/SKILL.md <scratch>`)
   immediately before editing it — not `git show HEAD:`. Slices 0057_01–05 apply before this one and
   ptp never commits, so `HEAD` holds the pre-epic text, not the text this slice actually edits.
2. Choose section boundaries at existing top-level (`##`) headings that correspond to one operation or
   one sub-contract. Do not split mid-section, and create no new section other than the single
   `## Section index` this protocol adds. One section is pinned:
   `skills/ptp-review-loop/SKILL.md`'s Codex review-pass section stays in `SKILL.md`, because the
   payload tasks assert against its four kind rows in place.
2b. Record the split as a manifest before moving anything: one row per section as
   `<pre-split heading>` → `<destination reference path>` → `<trigger>`, where each trigger names the
   concrete operation that loads that file and no two triggers within a skill are the same. The
   manifest is what tasks 5.1–5.3 reproduce and verify, so every section's destination and trigger are
   fixed before the edit rather than chosen mid-move.
3. Move the chosen sections **byte-for-byte** into `skills/<name>/references/<kebab-section>.md`, each
   reference file opening with a one-line `> Loaded from skills/<name>/SKILL.md when: <trigger>.`
4. In `SKILL.md`, delete each moved section outright and collect **all** index entries — one line per
   reference file, naming its path and the trigger that loads it — in a single `## Section index`
   section placed directly after the contract summary. No index line is inserted at a removed section's
   former position, because that would land inside the preceding retained section and break step 5's
   byte-identity requirement.
5. Verify by reconstruction: every `##` heading of the pre-edit capture appears in exactly one of
   `SKILL.md` or its reference files; every **moved** section body is byte-identical to its pre-edit
   counterpart apart from the leading `> Loaded from …` line; and every **retained** section body in
   `SKILL.md` is byte-identical to its pre-edit counterpart. The only permitted new text is the section
   index and the per-reference loader lines — a word-count tolerance is not sufficient, because it
   cannot catch a reworded retained section.
6. Re-point citations: `grep -rn "skills/<name>/SKILL.md:" commands/ skills/ agents/ scripts/
   workflows/ README.md` — the active surfaces only, never `openspec/changes/archive/` or
   `openspec/analysis/`, which the proposal's non-goals exclude — and update any `path:line` reference
   that now points into moved text.

No normative sentence is reworded in this slice. Any wording change discovered during the split is out
of scope and is left to the owning slice.

## Codex payload composition

The current protocol (`commands/codex-review-plan.md` steps 1 and 4) inlines *every* artifact in the
change folder. It is replaced by a required-set table:

| Review kind | Inlined payload |
|---|---|
| `artifact` | `proposal.md`, `design.md` (when present), `tasks.md`, `specs/**/spec.md`, the authoritative `openspec validate --strict` result, cited source excerpts |
| `code` | the contract artifacts (`proposal.md`, `design.md` when present, `tasks.md`, `specs/**/spec.md`), the merge-base diff, the validate result, test results, cited source excerpts |
| `brainstorm` | `brainstorm.md`, cited source excerpts; no validate result |
| `prd` | `prd.md`, cited source excerpts; no validate result |

- **`commands/codex-review-uncommitted.md` is a carve-out.** It grades the *working tree* against an
  *optional* contract, so it keeps its own diff scope (staged + unstaged + untracked, never a
  merge-base diff) and keeps working with no change folder at all. It adopts only the exclusions and
  the required-set discipline of the `code` row: contract artifacts are inlined when a change id was
  given and omitted when none was, and `TLDR.md`/`effort.md` are never inlined. Its `code` row entries
  for the merge-base diff and the validate result do not apply to it.
- `TLDR.md` and `effort.md` are inlined for no kind. This matches the code-review contract, which
  already excludes them (`skills/ptp-review-loop/SKILL.md:584-586`).
- `brainstorm.md` is inlined for kind `artifact` only when a specific open finding disputes the source
  of a decision, and then only for the iteration that carries that finding.
- **Iteration ≥ 2, fresh Codex process:** re-inline the *current* text of the same required set, plus
  the compact open and rejected finding state the loop already tracks. Never an earlier version of an
  artifact, never an unchanged unrelated file, never narrative iteration history.
- **Unchanged by this slice:** closed-book remains the default; `-s read-only` and the stdin pipe stay;
  the resolved `review.minSeverity` literal, the banned-manual-task instruction, the "run no commands"
  block, and the byte-identical `VERDICT:` line all stay exactly as they are.
- **Explicitly not adopted:** path-based sandbox reads, and resumed-session delta prompting (item 3 of
  the analysis' numbered list). Both remain gated behind the separate Windows experiment.

## Measurement record

`openspec/analysis/ptp-token-reduction-b1-result.md` carries, per measured surface, the 0057_01
baseline count, the post-B1 count, the percentage reduction, and the acceptance-criterion verdict, plus
the measured tree identity and the method used. Because ptp never commits, the measured tree is
normally `HEAD` **plus uncommitted edits**: the record names the `HEAD` sha *and* a dirty-state digest
over the measured globs, never a bare sha that would imply a clean tree it did not measure. Method
resolution order: (1) 0057_01's recorded fixture corpus and tooling; (2) if that tooling is absent at
apply time, a rendered-entry-point sweep over the same representative corpus 0057_01 used — for each
corpus action, the words of the files actually loaded for it, so text moved into `references/*.md`
counts only for an action that loads it — with the corpus named in the record. A raw `wc -w` sweep over
every file in the globs is **not** an acceptable fallback: sectioning moves words between files without
removing them, so such a sweep measures neither the criterion nor this change. If 0057_01's corpus
cannot be reproduced at all, the record reports the proxy as unavailable and issues no ≥60% verdict
rather than issuing one from a different measurement. When attributed input-token telemetry is unavailable, the record
reports the word-count proxy against the ≥60% criterion and marks the telemetry criterion explicitly
pending, as the acceptance criteria permit
(`openspec/analysis/ptp-token-reduction.md:396`). A shortfall is recorded as a shortfall; the record is
never tuned to pass.

## Assumptions

1. Slices 0057_01–05 apply before this one; this slice edits only what they leave behind.
2. 0057_01 owns the baseline path and method; nothing here hardcodes that path.
3. Reference files inside a skill directory are read on demand rather than loaded with `SKILL.md`, so
   moving text into `references/` genuinely removes it from a narrow action's entry cost.
4. Text moved during sectioning is verbatim, so no sibling slice's decision can be disturbed by it.
