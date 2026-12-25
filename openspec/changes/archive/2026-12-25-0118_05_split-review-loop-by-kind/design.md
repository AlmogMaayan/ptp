## Decisions

**A kind file answers what the shared step asks.**  The shared step points at its section in the kind file and does not say what is there.

| Heading in a kind file | Asked by |
|---|---|
| `## Precondition` | `## Inputs` |
| `## Review pass (step (b))` | step (b) |
| `## Fix (step (g2))` | step (g2) |
| `## Verify (step (h))` | step (h) |
| `## Finding key` | steps (d) and (e) |
| `## At a terminal state` | the next command in `DONE`, and the marker section |

`prompt-kind.md` keeps its own headings, which name the same steps, and gains only `## Finding key`.  So `SKILL.md` names the step, never the exact heading.  Under the review pass, each reviewer has one bullet on one line, starting `` - `ptp`: `` or `` - `codex`: ``.

The brainstorm and prompt files write out their whole key, because the artifact file they borrow it from today is not loaded.

**Where the text goes.**

| Text | New place |
|---|---|
| the `kind=` preconditions | each kind file; the `codex --version` check stays |
| the review passes and first-iteration payloads | each kind file |
| the disputed-decision rule | `artifact-kind.md` |
| the scout map rule, and the missing `brainstorm.md` that no fix can solve | `brainstorm-kind.md` |
| the per-kind fix rules, verification and next command | each kind file |
| the marker file name | each kind file but the prompt one |
| the `gateState` rules, the timing and missing notice of the script's fingerprint, and the hard rule on skipping a review | `code-kind.md` |
| the key for an unrankable severity | `code-kind.md` |
| who runs validation or `scripts/ptp-check.js` for Codex | each kind file; the rule that the caller runs every check and Codex runs nothing stays |

**What stays shared.**  The two rules for every Codex payload stay, and speak of the kind's required set.  Size measurement, `openFindings` and `trimmedDocuments` stay with their `artifact` and `brainstorm` condition, because two kinds share them.  The `dispatch-record.md` link stays, because `scripts/ptp-apply-role-tests.js` requires it in `SKILL.md`.

**What is deleted as a repeat.**  The prompt exceptions in *Fix dispatch*, (g1), (g2), (h), the cap report and the marker rules, because `prompt-kind.md` states each one.  The `## Stable finding key` section, because step (d) names the kind file.

**One sentence settles conflicts.**  The section index says: load exactly one kind file, the one for this run's `kind`, before step (a), and follow it where it differs from `SKILL.md`.

**A forbidden phrase is guarded in both files.**  `brainstorm-no-old-parenthetical` keeps watching `SKILL.md`, as the `review-brainstorm` spec requires, and gets a twin for `brainstorm-kind.md`.

## Checks

`skills/ptp-review-loop/behavior-tests.md`.  A moved check changes only the part of its pattern that names the old bullet: the review passes match the bullets above, and `check-call-verify` matches `ptp-check.js` under `## Verify (step (h))`.

| Id | File | Check |
|---|---|---|
| `check-call-main-pass`, `check-call-codex-pass`, `check-call-verify` | `artifact-kind.md` | moved |
| `brainstorm-decision-quality-pointer`, `brainstorm-required-set-unchanged`, the three `scout-map-` ids | `brainstorm-kind.md` | moved |
| any check the lower slices added on text that moves | the file that holds it | moved |
| `kind-load-one` | `SKILL.md` | requires `exactly one kind file` |
| `kind-no-payload` | `SKILL.md` | forbids `First-iteration payload` |
| `kind-no-old-key-file` | `SKILL.md` | forbids `stable-finding-key` |
| `kind-key-code` | `code-kind.md` | requires `line_range_bucket`, then `<unlabeled>` |
| `kind-key-artifact`, `kind-key-brainstorm`, `kind-key-prompt` | each file | requires `## Finding key`, then `artifact_filename` |
| `kind-no-apply` | `code-kind.md` | requires the ban on `/ptp:apply` |
| `kind-no-plan` | `artifact-kind.md` | requires the ban on `/ptp:plan` |
| `kind-no-brainstorm` | `brainstorm-kind.md` | requires the ban on `/ptp:brainstorm` |
| `brainstorm-no-old-parenthetical-kind` | `brainstorm-kind.md` | forbids the same phrase |

`scripts/ptp-apply-role-tests.js`, in a block marked `0118_05`: each file in the Impact list's *Citing files* requires the kind file it uses.  `ptp-skill-contract` requires `references/<kind>-kind.md`.

## Words one run loads

The count is `wc -w` of `SKILL.md` plus the files below, for a run with a finding to key.  References this slice does not touch are left out.

| Kind | Loaded beside `SKILL.md` before | Words today | Expected cut |
|---|---|---|---|
| code, artifact, brainstorm | `stable-finding-key.md` | 10,130 | about 900 to 1,000 |
| prompt | `stable-finding-key.md`, `prompt-kind.md` | 10,650 | about 1,400 |

After the split, a run loads `SKILL.md` and its own kind file.

"Today" is the text before the lower slices, which cut it further.  So the apply run measures "before" on the text it finds.  A cut under 700 words for any kind means that repeats are left.
