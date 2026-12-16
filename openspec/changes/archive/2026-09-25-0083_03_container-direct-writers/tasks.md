Line numbers are pre-0083_01; match the quoted anchor text if they have shifted.

## 1. Change selector

- [x] 1.1 `skills/ptp-change-selector/SKILL.md` §4 bullets (lines 179-182): `/ptp:brainstorm`, `/ptp:analyze`, new `/ptp:prompt-write` and `/ptp:brainstorm-full` allocate `epic_str_00_<desc>`, not "keeps the same id"; `/ptp:plan`'s full-id exception excludes `_00` per §4c; add the container-writer rule and second-container STOP; §5 line 227 names `XXXX_00_<subject-slug>`; verify: `grep -c 'epic_str_00_'` prints at least 3. [prose-exempt: epic-allocating producers]
- [x] 1.2 Same file: add §4c "Planning from a container" (story number, slug, read-in-place, no write) and the story-then-container epic-level file lookup, with the full-story-id context-only rule; verify: `grep -c '^### 4c'` prints 1 and `grep -ci 'story first'` prints at least 1. [prose-exempt: planners and epic-level file readers]

## 2. Direct writers

- [x] 2.1 `skills/ptp-prompt-write/SKILL.md` line 36: a bare container id counts as an existing change; lines 42-45 and 88-89: fresh allocation creates `XXXX_00_<desc>`; lines 111-114: for a container recommend `/ptp:plan <container-id>`; verify: `grep -c 'XXXX_01'` prints 0 and `grep -c 'XXXX_00_<desc>'` prints at least 1. [prose-exempt: prompt-write runs]
- [x] 2.2 `skills/ptp-analyze/SKILL.md` lines 16, 105-110 and 167: always a fresh `XXXX_00_<subject-slug>` container; lines 153 and 178: recommend `/ptp:plan <container-id>` or `/ptp:brainstorm <container-id>`; verify: `grep -c 'XXXX_01'` prints 0 and `grep -c 'XXXX_00_<subject-slug>'` prints at least 2. [prose-exempt: analyze runs]
- [x] 2.3 `commands/brainstorm.md` line 49: free text allocates `XXXX_00_<desc>`, a full id is kept, and the second-container STOP is cited, and "ensures the later `/ptp:plan` keeps the same id" is dropped; line 70: also read the target folder's `prompt.md` and `analysis.md`; verify: `grep -c 'XXXX_01_<desc>'` prints 0 and `grep -c 'XXXX_00_<desc>'` prints at least 1. [prose-exempt: brainstorm runs]
- [x] 2.4 `skills/ptp-brainstorm-full/SKILL.md` line 29 and `commands/brainstorm-full.md` line 3: free text yields a container id, a full id is kept, and the second-container STOP is cited; verify: `grep -c 'XXXX_00_<desc>'` prints at least 1 in each. [prose-exempt: brainstorm-full runs]

## 3. Readers

- [x] 3.1 `skills/ptp-review-brainstorm/SKILL.md` *Locating* (lines 54-79): insert the container step between steps 1 and 2 and the review-once rule; `skills/ptp-review-brainstorm-full/SKILL.md` lines 52-56: fixes edit the located file; verify: `grep -ci 'epic container'` prints at least 2 and at least 1. [prose-exempt: brainstorm reviewers]
- [x] 3.2 `commands/review-plan.md` line 74 and `commands/codex-review-plan.md` line 60: the disputed-decision `brainstorm.md` read cites the §4 lookup; verify: `grep -ci 'epic container'` prints at least 1 in each. [prose-exempt: plan reviewers]

## 4. Plan

- [x] 4.1 `commands/plan.md` step 1 (line 45): a bare `XXXX_00_<slug>` id plans the epic's next story per §4c, STOPping when it names no folder, and drop the same line's "no guaranteed-abort precondition" claim; verify: `grep -c '§4c'` prints at least 1. [prose-exempt: plan runs]
- [x] 4.2 `commands/plan.md` *Preconditions* (lines 23-34): add the container lookup, the no-copy exception to the ordering invariant, and the context-only rule for a full story id; verify: `grep -ci 'epic container'` prints at least 3. [prose-exempt: plan runs]

## 5. Verification

- [x] 5.1 Final check over the files above: `node scripts/ptp-skill-behavior-tests.js` exits 0; `node scripts/check-prompt-budgets.js` reports no line naming a file this change edited that it did not report before; `npx -y openspec validate 0083_03_container-direct-writers --strict` passes.
