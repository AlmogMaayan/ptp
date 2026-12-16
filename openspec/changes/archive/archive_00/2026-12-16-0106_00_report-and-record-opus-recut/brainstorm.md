<!-- budget-exception: the prompt carries 14 open questions, and each default needs a verdict against the code -->

## Decision

Add `opus-recut` as a sixth stage-record kind, written by the ptp-full outer session into each checked slice's `stages/` folder.

Give the ptp-full report an always-rendered "Opus re-cut" section: one line per Opus slice and one summary line.

The stage-record family already supplies the atomic write, the tolerant read, the non-deciding rule and the archive carry (`openspec/specs/stage-records/spec.md:20-32`, `:168-178`, `:250-254`).

Thirteen of the 14 defaults stand as written.  Default 14 cannot hold alone: see the first rule.

The code forces four more rules.

- **The always-rendered report rule sits in `skills/ptp-full/SKILL.md`.**  `opus-recut.md` loads only when the pass runs (`skills/ptp-full/references/opus-recut.md:1`), so after a step-1 STOP nothing would load the "did not run" line.  The record contract and the reason list stay in the reference.
- **Records are written in one batch, when the pass ends or STOPs.**  No write can then fall between a file listing and its comparison (`opus-recut.md:26`), and every split lineage has settled by then.
- **A record goes only into a slice folder that already exists.**  A child left standing as `NEEDS SPLIT` may have no folder.  Creating one would change how `/ptp:plan-multiple` reads that id (`commands/plan-multiple.md:40`).
- **A split parent's `stages/` folder is dropped, never moved, on both paths.**  `skills/ptp-change-selector/SKILL.md:226-228` and `commands/plan-multiple.md:182-184` name only `brainstorm.md` and `analysis.md`, or "any other file".  Without the rule a parent's old record lands in the first child and claims a check that never ran.

## Alternatives

- **Report lines only, no file** — the smallest change, touching only `skills/ptp-full/SKILL.md` and its spec.  Rejected: the evidence ends with the session, so a skip in a past run cannot be shown afterwards.  That fails the prompt's second goal.
- **One record per epic, in the container's `stages/`** — one write per run, and no grandchild or deleted-parent cases.  Rejected for four reasons.  A container may hold only review markers (`skills/ptp-artifact-contract/SKILL.md:183-184`).  A `/ptp:full-plan` run that falls back to one plan has no container (`commands/plan-multiple.md:177`, `opus-recut.md:13`).  A per-slice list does not fit one `terminalState` (`stage-records/spec.md:16-18`).  The container archives apart from its stories (`commands/archive.md:143`), so an archived slice would lose its evidence.
- **A `stages/opus-recut.json` file outside the family, keeping five kinds** — leaves `stage-records/spec.md:55` untouched.  Rejected: it restates the atomic write, the tolerant read and the non-deciding rule in a second place.  `/ptp:status` must name the file anyway, because it reads kinds by name (`commands/status.md:146-148`).
- **Record only Opus slices** — fewer writes.  Rejected: a missing record would then mean either "not Opus" or "never ran", which is the gap the prompt closes.

## Assumptions

- The new kind joins the lifecycle family, whose rules already fit it: no `reviewTally`, no `fingerprint`, no `gateState` (`stage-records/spec.md:86-88`).
- The section renders on every report once Phase A has started, step-1 STOPs included.  With no slice ids it is the "did not run" summary alone.  A slice the pass walked keeps its line after a later re-cut replaces it.  Defaults 4 and 8 cover the rest.  The Phase 0 STOP and the Codex-missing report come before Phase A, so they render nothing (`skills/ptp-full/SKILL.md:273-282`).
- The existing "Auto re-cut slices" section keeps its own rule (`skills/ptp-full/SKILL.md:286-302`).  The new lines live beside it, so default 2 holds.
- `/ptp:backlog-run` and `/ptp:prompt-write-and-full` need no edit.  Both pass the ptp-full report through verbatim (`skills/ptp-backlog-run/SKILL.md:721-725`, `commands/prompt-write-and-full.md:16`).
- The `/ptp:status` note sits in the plan row's notes cell, and the table keeps nine rows (`commands/status.md:177-189`).  "Not checked" is a neutral unknown, like the code review row's "unknown / not tracked" (`:188`), so default 11 does not break the tolerant read.  A container shows no note (`:26-32`).
- After a STOP caused by a changed file listing (`opus-recut.md:22`), the failing slice gets a `failed` record if its folder still exists.  If not, the report says no record was written.
- Three passages of `openspec/specs/full-plan/spec.md` contradict the new behaviour and must change: `:547` (a decline "SHALL NOT be named"), `:647` and `:661-669` (the folder stays "untouched"), and `:656-659` (a run with no Opus slice "behaves exactly as without the opus trigger").  So must `skills/ptp-full/SKILL.md:215` and `:303-304`.
- `skills/ptp-full/SKILL.md` measures 8,356 of 10,000 words with the script's own counter.  The script caps no reference file body (`scripts/check-prompt-budgets.js:31`, `:538-547`).  It already fails today on 8 violations, all in `commands/backlog-add-multiple.md` and `commands/backlog-draft-to-ready.md`.
- The version goes from 0.41.0 to 0.42.0, with a README changelog row (`.claude-plugin/plugin.json:4`, `.claude-plugin/marketplace.json:11`, `README.md:395`).
