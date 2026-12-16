Line numbers are pre-0083_01; match the quoted anchor text if they have shifted.  Apply after 0083_03, which creates §4c.

## 1. Change selector

- [x] 1.1 `skills/ptp-change-selector/SKILL.md` §4c (heading added by 0083_03): add rule "Decomposing with a container" per `design.md` (container input, fresh-split container, capsule, member no-write); verify: `grep -c 'Decomposing with a container'` prints at least 1. [prose-exempt: plan-multiple and brainstorm-decompose runs]
- [x] 1.2 §4 bullets for `/ptp:plan-multiple` and `/ptp:brainstorm-decompose` ("calls this once", lines 178-179) cite that rule; §4b rule 1 ("The parent is replaced, never kept", line 195) adds "never touches the epic container"; §5 `/ptp:full` bullet (line 247) accepts a container id; each edit cites `§4c`; verify: `grep -c '§4c'` prints at least 4. [prose-exempt: change-selector producers]

## 2. Plan-multiple

- [x] 2.1 `commands/plan-multiple.md` argument-hint (line 3), "Interpret it both ways" (line 36), "Epic allocation (beat 1)" (line 38) and the modes table (lines 52-57): add container mode, tested before re-cut; verify: `grep -ci 'container mode'` prints at least 3. [prose-exempt: plan-multiple runs]
- [x] 2.2 Same file, beat 1 order (line 42), step 1 gather (line 92), step 2 slice id (line 146), fallback (line 165): container allocates no epic, leaf is the container id, slices numbered per §4c, fallback hands the container id to `/ptp:plan`; verify: `grep -c 'container id'` prints at least 4. [prose-exempt: plan-multiple runs]
- [x] 2.3 Same file step 4 (lines 167-175): fresh split moves `prompt.md`, `brainstorm.md`, `analysis.md` into the new container, else (including no input folder, replacing "skip this step") writes the capsule; container mode moves nothing; re-cut unchanged; step 2's no-persist note (line 159) and hard rules (lines 331, 337) match; verify: `grep -c 'brainstorms/<id>-brainstorm.md'` prints 0. [prose-exempt: plan-multiple runs]
- [x] 2.4 Same file: condition 1 cell (line 271) names the beat-2 container write, member prompt (lines 286-299) names the container id as read-only context, report (lines 316-326) names the container; verify: `grep -ci 'read-only context'` prints at least 1. [prose-exempt: plan-multiple members]

## 3. Brainstorm-decompose

- [x] 3.1 `commands/brainstorm-decompose.md` lines 3, 31-41, 46-48, 67-72: container id allocates no epic and is read in place; beat 2 (lines 76-82) writes the fresh-split capsule; fallback (lines 112-121) hands a fresh story id; verify: `grep -c 'XXXX_00_'` prints at least 2. [prose-exempt: brainstorm-decompose runs]
- [x] 3.2 Same file: condition 1 (lines 142-147), member prompt (lines 158-161) and hard rules (lines 184-192) cover the container write, read-only context and "capsule is not an umbrella doc"; verify: `grep -ci 'capsule'` prints at least 3. [prose-exempt: brainstorm-decompose members]

## 4. Full and prompt-write

- [x] 4.1 `skills/ptp-full/SKILL.md` Inputs row (line 28), step 0 (lines 57-74) and step 1 (line 75): a container id writes in the container and passes on; slice set is story ids only; legacy `_01` unchanged; `commands/full.md` and `commands/full-plan.md` line 8 name the container input; verify: `grep -ci 'container'` prints at least 3, 1, 1. [prose-exempt: full runs]
- [x] 4.2 `skills/ptp-prompt-write/SKILL.md` "suggested next command" (lines 111-114, as 0083_03 left it): a container also suggests `/ptp:full <container-id>`; verify: `grep -c '/ptp:full <container-id>'` prints 1. [prose-exempt: prompt-write runs]

## 5. Verification

- [x] 5.1 Final check over the files above: `node scripts/ptp-skill-behavior-tests.js` exits 0; `node scripts/check-prompt-budgets.js` reports no line naming a file this change edited that it did not report before; `npx -y openspec validate 0083_04_container-planning-orchestrators --strict` passes.
