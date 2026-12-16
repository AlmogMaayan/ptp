# Brainstorm — 0057_06_prompt-and-codex-payload-compaction

## Problem

B1 (compact artifacts and prompts) has, by the end of slice 05, compacted what PTP *writes*. It has
not compacted what PTP *renders into a model's context*: the command files, the skill bodies, the
frontmatter description inventory, the two agent prompts, and the closed-book Codex review payload.
Measured today (`wc -w`, this branch):

| Surface | Files | Words |
|---|---:|---:|
| `commands/*.md` | 56 | 80,846 |
| `skills/*/SKILL.md` | 43 | 198,437 |
| `agents/*.md` | 2 | 4,739 |
| skill frontmatter `description:` | 43 | 4,931 |
| command frontmatter `description:` | 56 | 2,255 |
| agent frontmatter `description:` | 2 | 65 |

Only 3 of 56 command files are under 300 words; 12 `SKILL.md` files exceed 5,000 words and 6 exceed
10,000 (`ptp-telemetry` 23,458, `ptp-backlog` 21,256, `ptp-backlog-write` 19,560,
`ptp-github-projects-gh` 13,112, `ptp-review-loop` 12,452, `ptp-backlog-run` 11,617). A narrow action
such as "read the backlog" loads a 21,000-word entry point. Descriptions are presented for routing
even when the skill body is never loaded, so they are paid on every turn.

Separately, every closed-book Codex review iteration re-inlines *every* artifact in the change folder
(`commands/codex-review-plan.md` step 1 reads `brainstorm.md` and `TLDR.md` too) and re-sends the whole
payload after each fix.

This slice is the last B1 slice: it also has to re-measure the finished B1 state against the
0057_01 baseline and record the acceptance-criteria verdict.

## Assumptions (autonomous mode — no user questions were asked)

1. **Ordering.** 0057_01…05 land before this slice. This slice edits only what those slices leave
   behind; it never re-decides a policy they own. It may delete, move, or shorten text, but it changes
   normative behavior only for the two contracts it owns (prompt-surface budgets, Codex payload
   composition).
2. **Baseline location.** 0057_01 owns the baseline artifact and the measurement method. This slice
   *consumes* them; it hardcodes no baseline path. If 01's tooling is absent at apply time, the
   fallback is a `wc -w` sweep over the same file globs, with the method recorded in the result.
3. **Description budget contradiction.** The task brief asks for "under about 800 words total" across
   skill *and* command descriptions; with a 10-word floor over 99 files that is arithmetically
   impossible (99 × 10 = 990). The source analysis budgets 800 words for the *skill* inventory only
   (`openspec/analysis/ptp-token-reduction.md:223`). Resolution: per-description 10–25 words is the
   binding rule; inventory ceilings are skills ≤ 800 and commands ≤ 900 words (combined ≤ 1,700,
   a 76% cut from 7,186).
4. **"Ordinary command".** A command is ordinary when an owning skill already exists for it. Commands
   with no owning skill (`plan`, `effort`, `apply`, the `review-plan`/`codex-review*` protocol files)
   are themselves the owner of their policy; they are exempt from the 300-word target but still may
   not duplicate a policy another file owns. Their bodies are compacted by slices 03 and 04.
5. **Splitting is a move, not a rewrite.** Text moved out of an oversized `SKILL.md` into a
   `references/` file is moved verbatim. No normative sentence is reworded during the split, so no
   behavior can change and no sibling slice's decision is disturbed.

## Decision

Enforce a small set of mechanically checkable prompt-surface budgets, back them with a checked-in
budget checker so every requirement is agent-verifiable, section the six oversized skills by moving
(not rewriting) operation-specific text into `references/` files, turn the `ptp` umbrella skill into a
router plus a policy-owner index, and replace the "inline every artifact" step of the closed-book Codex
protocol with a per-kind required-payload table. Then re-run 0057_01's measurement and write the B1
result record.

## Alternatives considered

**A. Prose rules only — "be brief", no checker.**
Cheapest to implement and touches no tooling. Rejected: the analysis' own diagnosis is that reviewers
regenerate removed prose (`ptp-token-reduction.md:75`, option A "expected saving modest and unstable").
Every requirement would also be unverifiable by an agent, which `tasks-authoring` forbids.

**B. Budgets + checked-in budget checker + verbatim sectioning + per-kind payload table. (chosen)**
A single `scripts/check-prompt-budgets.js` makes each budget a command with an exit code, so the whole
slice's task list is automatically verifiable and the budgets stay enforced after the slice archives.
Sectioning by verbatim move keeps a 23,000-word normative contract intact while removing it from the
entry-point cost of a narrow action. Cost: one new script, and 6 skills gain a `references/` folder.

**C. Machine-first extraction — rewrite the oversized skills as scripts returning JSON.**
Largest long-term saving. Rejected for this slice: the analysis explicitly scopes it to "later epics C"
(`ptp-token-reduction.md:109-115`, `379-381`) after B1 stabilizes, and rewriting a normative
21,000-word state-machine contract into code inside a prompt-compaction slice would put behavior change
and token reduction in the same blast radius.

**Codex payload — path-based sandbox reads / resumed-session delta prompting.** Rejected here by the
source analysis: `ptp-token-reduction.md:318-324` requires closed-book to remain the default until a
separate Windows experiment covers sandboxed OpenSpec denial, nested PowerShell quoting, transient
sandbox spawn failure, and reviewer-context loss. This slice adopts only items 1 and 2 of that
numbered list, not item 3.

## Risks

- **A 25-word description degrades routing.** Trigger-phrase-heavy descriptions (`ptp-analyze`) carry
  real routing signal. Mitigation: the rule requires a routing *sentence* — what the skill does plus
  its trigger — and the checker enforces a 10-word floor so a description cannot become useless.
- **Moved text breaks `path:line` citations.** Specs and commands cite `skills/X/SKILL.md:NN`.
  Mitigation: a re-point task plus a repo-wide grep for citations into the six split files.
- **Sibling-slice edit collisions** on `commands/review*.md` and `skills/ptp-review-loop/SKILL.md`
  (slice 04). Mitigation: assumption 1 — this slice runs last and only removes duplication.
