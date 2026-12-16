# Brainstorm — analyze writes to change folder

> Autonomous-mode brainstorm (invoked from /ptp:plan-multiple → /ptp:plan). No clarifying
> questions were asked; assumptions are documented inline.

## Topic

Change `/ptp:analyze` so its analysis doc is written into `openspec/changes/<change-id>/`
instead of `openspec/analysis/`. If no relevant change exists, the analyze skill should create
a minimal change folder (allocating an epic) to house the analysis doc. The hard rules in both
`commands/analyze.md` and `skills/ptp-analyze/SKILL.md` that prohibit writing to
`openspec/changes/` must be updated.

## Project context explored

- `commands/analyze.md` is a thin wrapper: it delegates all methodology to the `ptp-analyze`
  skill and only restates a short "Hard rules" list (read-only on source, no `openspec/changes/`,
  no epic allocation, no fix, recommend-don't-perform). It also has a `## Branch safety` section.
- `skills/ptp-analyze/SKILL.md` owns the methodology: classify → route → investigate → write doc
  to `openspec/analysis/YYYY-MM-DD-<subject>-analysis.md` → hard rules → stop & recommend.
- `skills/ptp-change-selector/SKILL.md` §4 owns the epic-allocation algorithm (scans active +
  archived for the next epic number) and §3 owns selector resolution. §5 lists who may allocate:
  "Producers (`/ptp:plan-multiple`, `/ptp:plan`, `/ptp:brainstorm`)" — Role A. `/ptp:analyze`
  is currently NOT a producer; it is explicitly excluded from allocating epics.

## Assumptions (documented, not asked)

1. **Single deployable artifact.** The command and skill are two files in one plugin repo,
   shipped together. There is no runtime boundary that lets one ship without the other reaching
   users. A state where `commands/analyze.md` forbids `openspec/changes/` writes while the skill
   performs them (or vice versa) is internally contradictory and not independently shippable.
2. **Target change resolution.** Given a subject, "the appropriate change" is: (a) if an active
   change is contextually relevant, write the doc into its folder; (b) else allocate a new epic
   and create a minimal change folder. The doc keeps its dated `…-analysis.md` filename, now
   living under `openspec/changes/<change-id>/`.
3. **Epic-allocation reuse.** Analyze becomes a limited producer and reuses `ptp-change-selector`
   §4 verbatim rather than inventing its own numbering. This is a doc/reference change.
4. **"Minimal change folder"** means the analysis doc only — analyze still must NOT write
   proposal/design/tasks/spec-delta (that stays `/ptp:plan`'s job). The relaxation is narrow:
   only the analysis doc may land under `openspec/changes/`.
5. **No test harness.** This repo is Markdown command/skill definitions; "verification" is
   internal consistency between the two files plus the change-selector reference, not a unit run.
6. **Relevance is a judgment call, not a hard selector.** The analyze skill, having just done a
   read-only investigation, is well-placed to judge whether an active change's scope overlaps the
   subject. We instruct it to prefer an existing relevant active change and to allocate only when
   none is relevant — without inventing a brittle keyword-matching algorithm. When ambiguous,
   the default is to allocate a fresh single-story change so the analysis is never silently
   filed under an unrelated change.

## Approaches considered

**Approach A — One coherent change (CHOSEN).**
Treat the command + skill edits as a single OpenSpec change. Both files mutate together: skill gets
new target-path logic + epic-allocation reference + relaxed hard rules + updated description; command
gets its mirrored hard rules and intro/description updated to match; `ptp-change-selector` Role A
list gains `/ptp:analyze` for internal consistency. Ships atomically.
- Pro: the consistency constraint is a hard coupling — the two files describe one behavior from two
  altitudes. Splitting produces a self-contradictory intermediate shipped state. One change = one
  review = guaranteed consistency.
- Con: touches "two concerns" (path redirect + epic allocation), but they are inseparable —
  redirecting the path requires knowing which change folder, which requires the resolution/allocation
  logic. You cannot ship the redirect without the resolution.

**Approach B — Split: (1) skill behavior, (2) command mirror. REJECTED.**
After slice 1 ships, the command's hard rules still say "no `openspec/changes/`" while the skill
writes there — a contradictory, non-shippable intermediate. Violates independently-shippable.

**Approach C — Split: (1) redirect to existing change, (2) auto-create-when-missing. REJECTED.**
Slice 1's "fall back to old path when no change exists" is throwaway scaffolding the request never
asks for, and slice 1 already must relax the same two hard rules in both files, so slice 2 re-touches
the identical hard-rule blocks. The independence is illusory; both slices edit the same lines.

## Recommendation

**Approach A — one coherent, independently-shippable change.** The request is a single behavioral
redirect whose implementation is irreducibly coupled across exactly two tightly-bound files (plus a
one-line consistency edit to `ptp-change-selector`). Both candidate splits produce a contradictory or
throwaway intermediate state, failing the independently-shippable test. This is the textbook case
where decomposition would be artificial.

## Design sketch (carried into proposal/design)

- **Skill (`skills/ptp-analyze/SKILL.md`):**
  - Rewrite "Write the analysis doc" target path → `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md`
    with logic: resolve a relevant active change (write into it); else allocate a new epic via
    `ptp-change-selector` §4 and create a minimal `XXXX_01_<subject>` folder holding ONLY the doc.
  - Relax two hard rules: "No `openspec/changes/` artifacts" → narrowed to "only the analysis doc may
    be written under the change folder; still no proposal/design/tasks/spec-delta"; "No epic
    allocation" → "allocate via `ptp-change-selector` §4 when no relevant change exists."
  - Keep "No `openspec validate`" removed/narrowed only if needed — a minimal folder holding just an
    analysis doc is not a validatable change, so analyze still does not run validate.
  - Update frontmatter `description` and the Purpose line that say the doc goes to `openspec/analysis/`.
- **Command (`commands/analyze.md`):**
  - Update `description` frontmatter and the intro line referencing `openspec/analysis/`.
  - Update the `## Hard rules` block to mirror the skill's relaxed rules (drop the absolute
    `openspec/changes/` and epic-allocation prohibitions; keep no-proposal/design/tasks/spec-delta
    and no-fix; keep read-only-on-source).
- **Change-selector (`skills/ptp-change-selector/SKILL.md`):**
  - Add `/ptp:analyze` to the §4 producer list and the §5 Role A list (as a limited producer that
    allocates an epic only to house an analysis doc), so the allocation is sanctioned and the
    single-source-of-truth list stays accurate.
