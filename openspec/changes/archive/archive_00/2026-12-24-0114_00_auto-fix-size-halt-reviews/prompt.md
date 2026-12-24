# Prompt

## Understanding

Change the ptp plugin so that a review that halts on document size is fixed automatically.

`/ptp:full` must then keep going without asking the user.

The user's words: "these should be auto fixed. there's nothing in human input to help".

- **Today:** three growing rounds in a row halt the review, even when the document is under the word limit (`skills/ptp-review-loop/references/bounded-review.md:54-59`).  `/ptp:full` then stops (`skills/ptp-full/SKILL.md:80`, `:116`).
- **New behavior on growth:** trim the document without losing any requirement.  Fix the open real findings.  Review again.  Continue if the review is clean.
- **Scope:** this covers both the brainstorm review and the plan review.
- **Why the existing setting is not enough:** `review.autoRecutOnBudgetExceeded` is off by default.  It only splits slices.  It covers only the plan review (`skills/ptp-full/SKILL.md:45-55`).

## Assumptions

- "These" means the size halts in the user's pasted transcript.  They are ptp 0113 slices 03 and 05, and another project's brainstorm (`PHASE 2 ARTIFACT BUDGET EXCEEDED`).
- A lasting plugin fix is wanted, not only a one-time cleanup.
- Code is still never applied from a plan with open real findings.
- Fixes made just before a size halt get reviewed.  Today that halt skips the final fix check (`skills/ptp-review-loop/references/final-pass-fix-check.md:7`).
- Versions and `README.md` are updated per project rules.  Nothing is committed.
- When a document is really over its word limit, trim it first.  If trimming fails, split it automatically.
- Each document gets one trim and re-review, then a split.  Stop only if the split also fails.
- The new behavior is on by default, with no new setting.
- Only size halts are auto-fixed.  "Ran out of review rounds" stops are not.
- Standalone review commands trim too.  Only `/ptp:full` and `/ptp:full-plan` split automatically.
- 0113 slices 03 and 05 are repaired as a separate step after the plugin fix.

## Source

Captured via /ptp:prompt-write on 2026-12-23.
