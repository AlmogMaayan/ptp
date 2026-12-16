# Tasks — 0057_03_compact-plan-brainstorm-effort-writers

Paths are relative to the repo root. Replacement text for every edit is in `design.md` §3–§5 — use it
verbatim. Do not commit; ptp defers commits to `/ptp:deploy`.

## 0. Bind to 0057_02

- [x] 0.1 Read `0057_02_compact-artifact-contract-and-schema`'s delivered artifacts and record two facts:
      the **capability name** of the compact artifact contract and the **exact shell invocation** of the
      compactness linter. Resolve both **from `0057_02` itself** — `openspec/changes/0057_02_*/specs/*/` if
      it is still active, else `openspec/specs/<capability>/spec.md` if it has been archived — never from
      this change's own files. Verify each fact against its source, not against a repo-wide grep that this
      change's own text could satisfy:
      `ls -d openspec/changes/0057_02_*/specs/<resolved-capability-name>/ 2>/dev/null || ls -d openspec/specs/<resolved-capability-name>/`
      succeeds, and `grep -rnF "<resolved-linter-invocation>" openspec/changes/0057_02_* openspec/specs/`
      returns ≥1 hit. Substitute the resolved **capability name** wherever the replacement text below writes
      the placeholder `compact-artifact-contract`, and the resolved **invocation** wherever the replacement
      text writes the literal placeholder `<linter-invocation>` (design.md §3e). The prose phrase "compactness linter" is a stable descriptive label and is **not**
      substituted — task 1.4 asserts it survives verbatim. If either fact cannot be resolved from
      `0057_02` — no capability name, or no published linter invocation — **STOP and surface that to the
      user** rather than guessing or proceeding: `commands/plan.md` cannot be written without them, and
      `0057_03` declares `0057_02` a dependency precisely so this cannot happen. D7's fail-open rule is a
      **runtime** property of the linter call, not a licence to ship the call unwired.

## 1. commands/plan.md

- [x] 1.1 Apply `design.md` §3a and §3b (preconditions bullet, step 2(a) skip test). Verify:
      `grep -c "decision capsule" commands/plan.md` ≥ 1 and
      `grep -c "Context / Goals / Non-goals" commands/plan.md` = 0.
- [x] 1.1b Apply `design.md` §3b-bis to step 2(a)'s autonomous-mode block. Verify:
      `grep -c "2-3 options" commands/plan.md` = 0, `grep -c "2–3 options" commands/plan.md` = 0,
      `grep -c "compare the material alternatives and decide" commands/plan.md` = 1,
      `grep -c "the full design doc in one pass" commands/plan.md` = 0,
      `grep -c "subsection of the design doc" commands/plan.md` = 0, and
      `grep -c "goes into the design doc inline" commands/plan.md` = 0. The surviving "design doc" mentions
      outside step 2 (lines naming the `/ptp:brainstorm` artifact) are deliberately left alone per §3b-bis.
- [x] 1.2 Replace step 3's artifact list with `design.md` §3c verbatim. Verify:
      `grep -ci "Surface area" commands/plan.md` = 0, `grep -c "conditional" commands/plan.md` ≥ 2, and
      `grep -c "ask the user to try" commands/plan.md` ≥ 1 (the manual-QA ban survives).
- [x] 1.3 Replace step 4 with `design.md` §3d (validate only — the linter moves to step 5). Verify:
      `grep -c "compactness linter" commands/plan.md` = 0 at this point (it lands in 1.4).
- [x] 1.4 Replace steps 5 and 6 with `design.md` §3e and §3f. Verify:
      `grep -c "exactly one line" commands/plan.md` = 1, `grep -c "effort: <model>" commands/plan.md` = 1,
      `grep -c "compactness linter" commands/plan.md` = 1, `grep -c "never aborts planning" commands/plan.md`
      = 1, and the linter sentence appears **after** the `effort.md` write —
      `awk '/effort.md\` containing/{w=NR} /compactness linter/{l=NR} END{exit !(w && l && w < l)}' commands/plan.md`
      exits 0. Also assert the invocation is really wired, not left as a placeholder:
      `grep -cF "<linter-invocation>" commands/plan.md` = 0 and
      `grep -cF "<resolved-linter-invocation-from-task-0.1>" commands/plan.md` = 1.
- [x] 1.5 Delete the whole `## Model + effort rubric for /ptp:apply` section including its fix-mode
      disclaimer paragraph. Verify: `grep -c "^## Model + effort rubric" commands/plan.md` = 0,
      `grep -c "Anchor combinations" commands/plan.md` = 0, and
      `grep -c "Round-down trigger" commands/plan.md` = 0.
- [x] 1.6 Apply `design.md` §3h to `## Hard rules`. Verify: `grep -c "Historical record" commands/plan.md`
      = 1, `grep -c "current-state-only" commands/plan.md` ≥ 1,
      `grep -c "ask the user to try" commands/plan.md` = 2 (step 3 plus the hard rule), and
      `grep -c "TLDR" commands/plan.md` = 2 (the step-3 prohibition plus the hard rule) with no line
      instructing its creation.

## 2. Brainstorm surfaces

- [x] 2.1 Replace `commands/brainstorm.md` steps 5, 6 and 7 with `design.md` §4a, leaving step 8 and the
      step count untouched. Verify: `grep -c "2–3 options" commands/brainstorm.md` = 0,
      `grep -c "decision capsule" commands/brainstorm.md` ≥ 1, `grep -c "current truth" commands/brainstorm.md`
      = 1 (the current-state-only clause landed), `grep -c "why it lost" commands/brainstorm.md` = 1, and `grep -c "^8\. " commands/brainstorm.md` = 1.
- [x] 2.2 Replace `commands/brainstorm-only.md` steps 4, 5 and 6 with `design.md` §4b, keeping the
      `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` destination and step 7. Verify:
      `grep -c "2–3 options" commands/brainstorm-only.md` = 0,
      `grep -c "decision capsule" commands/brainstorm-only.md` ≥ 1,
      `grep -c "current truth" commands/brainstorm-only.md` = 1, `grep -c "why it lost" commands/brainstorm-only.md` = 1, and
      `grep -c "^7\. " commands/brainstorm-only.md` = 1.
- [x] 2.3 Replace `skills/ptp-brainstorm-full/SKILL.md` Phase A items 3, 4 and 5 with `design.md` §4c.
      Verify: `grep -c "Present 2–3 options" skills/ptp-brainstorm-full/SKILL.md` = 0,
      `grep -c "decision capsule" skills/ptp-brainstorm-full/SKILL.md` ≥ 1,
      `grep -c "current truth" skills/ptp-brainstorm-full/SKILL.md` = 1, `grep -c "why it lost" skills/ptp-brainstorm-full/SKILL.md` = 1,
      `grep -c "no full design document" skills/ptp-brainstorm-full/SKILL.md` = 1 (the capsule-only
      exclusion landed), and
      `grep -c "steps 2–7 of" skills/ptp-brainstorm-full/SKILL.md` = 1 (the cross-reference still resolves).
- [x] 2.3b Apply `design.md` §4e to the two `ptp-run-at-model` orchestration summaries. Verify:
      `grep -c "present options," commands/brainstorm.md commands/brainstorm-only.md` = 0 in both files and
      `grep -c "compare material alternatives, decide, persist the decision capsule to" commands/brainstorm.md`
      = 1 and the same = 1 in `commands/brainstorm-only.md`.
- [x] 2.4 Apply `design.md` §4d to `commands/brainstorm-full.md`. Verify:
      `grep -c "present options → recommend" commands/brainstorm-full.md` = 0 and
      `grep -c "compare material alternatives → decide" commands/brainstorm-full.md` = 1.

## 3. commands/effort.md

- [x] 3.1 Delete the whole `## Acknowledge the active main agent` section and insert `design.md` §5a's
      single sentence in its place — after the opening prose line, before `## Inputs`, leaving the YAML
      frontmatter untouched. Verify: `grep -c "^## Acknowledge" commands/effort.md` = 0,
      `grep -c "complexity recommendation only" commands/effort.md` = 1, and
      `sed -n '1,4p' commands/effort.md` still shows the intact `---` frontmatter block.
- [x] 3.2 Repair both cross-references per `design.md` §5b, including deleting the `## Inputs` **Mode**
      paragraph's now-dangling "including that section's statement…" clause. Verify:
      `grep -c "Acknowledge the active main agent" commands/effort.md` = 0,
      `grep -c "the sentence following it" commands/effort.md` = 2, and
      `grep -c "including that section's statement" commands/effort.md` = 0.
- [x] 3.3 Replace steps 5 and 6 with `design.md` §5c and §5d. Verify:
      `grep -c "exactly one line" commands/effort.md` = 1,
      `grep -c "effort: <model>" commands/effort.md` = 1, and
      `grep -c "canonical two-part block" commands/effort.md` = 0.
- [x] 3.4 Replace the fix-mode `### Output contract` first paragraph with `design.md` §5f. Verify:
      `grep -c "same two-part block" commands/effort.md` = 0,
      `grep -c "two-part block" commands/effort.md` = 1, and
      `grep -c "ephemeral" commands/effort.md` ≥ 2 (the fix-mode statements survive).

## 4. Specs and verification

- [x] 4.1 Confirm every `## MODIFIED Requirements` header in this change's deltas matches a live header
      byte-for-byte: for each of the three headers in `specs/effort-rubric/spec.md`, the two in
      `specs/run-at-model/spec.md` and the two in `specs/tasks-authoring/spec.md`, run
      `grep -Fc "### Requirement: <text>" openspec/specs/<capability>/spec.md` and require 1.
- [x] 4.2 Assert no writer surface still mandates a removed artifact:
      `grep -rn "TLDR.md" commands/plan.md commands/effort.md commands/brainstorm*.md skills/ptp-brainstorm-full/SKILL.md`
      returns only the two prohibition lines in `commands/plan.md`, and
      `grep -rc "always required" commands/plan.md` = 0.
- [x] 4.3 Assert the writer-side-only boundary: `git diff --name-only` (plus `git status --porcelain`) lists
      only `commands/plan.md`, `commands/brainstorm.md`, `commands/brainstorm-only.md`,
      `commands/brainstorm-full.md`, `commands/effort.md`, `skills/ptp-brainstorm-full/SKILL.md` and this
      change's own `openspec/changes/0057_03_.../` files — in particular no path under
      `skills/ptp-agent-roles/`, `skills/ptp-codex-mode/`, `skills/ptp-run-at-model/`,
      `skills/ptp-review-loop/`, `skills/ptp-review-brainstorm*/`, `commands/apply.md`,
      `commands/review-plan*.md`, `commands/codex-review-plan*.md`, `skills/ptp/SKILL.md` or `README.md`.
- [x] 4.4 Final verification: run
      `npx -y openspec validate 0057_03_compact-plan-brainstorm-effort-writers --strict` and require a pass;
      then run the linter invocation resolved in task 0.1 over this change id and record its findings in the
      report (findings do not block — D7 makes the linter fail-open at runtime, so a non-zero exit or an
      uninstallable linter is recorded and moved past). Task 0.1 has already guaranteed the invocation
      exists; if it did not, this change stopped there rather than reaching here.
