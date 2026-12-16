# Design — 0054_02_rename-review-markers-to-stages

## Scope of this document

`proposal.md > Design` states the substitution. This document covers what the substitution is *not*
allowed to break: the same-directory atomicity of the marker write, the self-exclusion of the marker
directory from the code fingerprint, and the archive carry rule — plus the guard that keeps
`openspec/prds/reviews/` out of the substitution.

## 1. The marker family and its owner

The contract has exactly one owner, `skills/ptp-review-loop/SKILL.md`, and every other file references
it rather than restating it — except where the restatement is itself normative (the `-full`
orchestrators, which perform their own combined write, and the six capability specs).

| loop `kind` | file (after this change) | reader |
| --- | --- | --- |
| `brainstorm` | `openspec/changes/<id>/stages/brainstorm.json` | `/ptp:status` brainstorm-review row |
| `artifact` | `openspec/changes/<id>/stages/plan.json` | `/ptp:status` plan-review row |
| `prd` | `openspec/changes/<id>/stages/prd.json` | none (no status column) |
| `code` | `openspec/changes/<id>/stages/code.json` | `/ptp:backlog-continue` skip predicate; `ptp-backlog` archive evidence |

The mapping, the field set, and every literal value are untouched. Only the directory segment moves.

## 2. Atomic write: target and temp move together

The protocol as written today (`ptp-review-loop` § *Review-convergence marker*):

1. Serialize the full marker object to a uniquely named temporary file **in the SAME `reviews/`
   directory** — e.g. `reviews/<kind>.json.<pid-or-rand>.tmp`.
2. Only after the complete write succeeds, replace `reviews/<kind>.json` with the temp file via a
   replace-if-exists rename.
3. On any write or replace failure, clean up the temp file and leave the live `reviews/<kind>.json`
   untouched.

After this change every one of those three path tokens reads `stages/`. **The word "SAME" is the
load-bearing part.** The step-2 rename is atomic because source and destination share a directory, hence
a filesystem; move the destination to `stages/` while the temp stays in `reviews/` and the operation
becomes a cross-directory move whose atomicity the contract no longer guarantees. The temp-name example
must therefore become `stages/<kind>.json.<pid-or-rand>.tmp`.

The same protocol is restated at four further sites, all of which must move in lockstep:

- `commands/review-full.md` — combined `stages/code.json` write, "*a uniquely named temp file in
  `stages/`*"
- `commands/review-plan-full.md` — combined `stages/plan.json` write, same phrasing
- `skills/ptp-review-brainstorm-full/SKILL.md` — combined `stages/brainstorm.json` write
- `skills/ptp-review-prd-full/SKILL.md` — combined `openspec/changes/<id>/stages/prd.json` write, which
  spells the temp directory out in full as `openspec/changes/<id>/stages/`

The failure semantics are unchanged: a failed first write leaves **no** marker (the consumer falls back
to running the review); a failed overwrite leaves the **prior** real marker (whose fingerprint almost
certainly mismatches, so it authorizes nothing); a marker-write failure is reported but never changes
the terminal state.

## 3. Fingerprint exclusion: all three digests, wildcard form retained

`ptp-review-loop` § *Code-marker fingerprint* → *Exclusions* is the most consequential occurrence. Its
current text excludes the marker directory from **every** digest input, not just `contractDigest`, and
does so by wildcard across **all** change folders:

> all paths under `openspec/changes/*/reviews/`, not merely this change's own (a path exclusion on the
> diff, and the same paths dropped from the `git ls-files --others --exclude-standard` list)

Both properties survive verbatim with `stages/` substituted, and both matter:

- **All three digests.** Where `openspec/` is gitignored — as it is in this repository — the exclusion is
  automatic for `trackedDigest` and `untrackedDigest`, git being blind to the folder. Where `openspec/`
  *is* tracked, an exclusion confined to `contractDigest` makes the marker **unimplementable**: the write
  that creates `stages/code.json` lands after the fingerprint is computed and *inside* the inputs it just
  hashed, so no marker could ever match itself and no skip could ever be authorized.
- **Wildcard, not own-folder.** A sibling marker — another kind's under this change, or any marker under
  another change folder, as a multi-story `/ptp:full-apply` run writes one per story — must not
  invalidate this marker. Narrowing the glob to this change's own folder would reintroduce exactly that.

The section's self-describing paragraph ("*this is a deliberate, narrowing refinement of the
`review-loop` capability's digest wording… the capability text should be amended to carry this exclusion
on all three digests; until it is, this section is the operative algorithm*") is preserved as-is with the
path substituted. Reconciling that acknowledged divergence is `0054_01`'s job, not this slice's — this
slice must not resolve it, only relocate it.

The corresponding capability sentence (`openspec/specs/review-loop/spec.md`, *The code
review-convergence marker carries a content fingerprint*) — "*The `reviews/` subfolder SHALL be excluded
from the contract set, so a marker is never an input to its own digest*" — moves to `stages/` with its
contract-set-only scope **unchanged**, preserving the divergence rather than silently closing it.

## 4. Archive carry rule

Two capabilities state, by path, that `openspec archive` carries the marker folder along with the
archived change as an unrecognized artifact:

- `review-loop`: "*`openspec archive` SHALL carry the `openspec/changes/<change-id>/reviews/` …*", plus
  the scenario asserting `openspec validate --strict` still passes and `archive` still succeeds and
  carries the folder, "*because `reviews/` is a sibling of `specs/` and is not an OpenSpec artifact*".
- `prd-location`: "*`prd.md` and `reviews/prd.json` are carried into the archive folder with it*".

Both move to `stages/`. The justification clause — sibling of `specs/`, not an OpenSpec artifact — is
equally true of `stages/`, so the reasoning transfers without amendment.

## 5. The `openspec/prds/reviews/` guard

Three occurrences must survive byte-identical:

- `openspec/specs/prd-location/spec.md:49` — "*writes NO marker under `openspec/prds/reviews/`*"
- `openspec/specs/prd-location/spec.md:62` — the retired location named in a
  no-longer-written-here clause
- `openspec/specs/review-loop/spec.md:172` — "*no `openspec/prds/reviews/` location is used*"

All three are **negative** references: they name where a marker is *not* written. Renaming them would
invent a retired location that never existed and would weaken a prohibition into a statement about a
different path. A blind `s|reviews/|stages/|g` hits all three, so any scripted substitution must protect
the `prds/reviews/` substring first — e.g. sentinel the longer match, substitute, then restore:

```
s|prds/reviews/|prds/@@KEEP@@/|g ; s|reviews/|stages/|g ; s|prds/@@KEEP@@/|prds/reviews/|g
```

An equally acceptable implementation is to edit by hand and assert the guard afterward. What is not
acceptable is an unguarded global substitution.

## 6. What deliberately does not move

- **`BOTH_PHASES_DONE`** — two distinct symbols sharing one literal: the marker's `gateState` value
  (`review-loop`, `review-severity`, `full-apply-review-target`) and the `ptp-review` agent's
  `terminalState` return read by `workflows/ptp-full-apply.js`'s convergence gate. Neither is a path,
  neither is matched by the substitution, and neither is renamed. The same holds for
  `PHASE1_DONE_CODEX_SKIPPED`, `PHASE1_CAP`, `PHASE2_CAP`, `LOOP_DONE`, and `LOOP_CAP`.
- **`workflows/*.js`** — verified to contain zero `reviews/` occurrences. The marker is written by
  prose-contract agents, not by the workflow script, so no executable changes.
- **Prose that says "the reviews marker"** without a path (e.g. the `full-plan` scenario title *The
  reviews marker does not break write-disjointness*). Still true after the rename — it is still a review
  marker — and rewriting it would add judgment to a mechanical delta.
- **`README.md`** and the **`backlog` capability spec** — verified to carry no marker-path reference.

## 7. Verification strategy

Every check is a grep or a CLI exit code, runnable by the implementing agent unaided:

| check | command shape | expectation |
| --- | --- | --- |
| no stragglers | `grep -rn "reviews/" agents commands skills workflows openspec/specs` | only the 3 `openspec/prds/reviews/` lines |
| guard held | `grep -rn "openspec/prds/reviews/" openspec/specs` | exactly 3 lines, unchanged |
| full accounting (repo) | `grep -ro "stages/" agents commands skills \| wc -l` | `96` |
| full accounting (specs) | `grep -ro "stages/" openspec/specs \| wc -l` | `71` |
| literals intact | `grep -ro "BOTH_PHASES_DONE" agents commands skills workflows openspec/specs \| wc -l` | `45` |
| spec validity | `npx -y openspec validate 0054_02_rename-review-markers-to-stages --strict` | exit 0 |

The `96` and `71` figures are measured pre-change **occurrence** counts (not line counts — the 96
occurrences in `agents/`, `commands/`, and `skills/` are spread over 73 matching lines). The specs carry
74 `reviews/` occurrences, of which 3 are the preserved `openspec/prds/reviews/` references, leaving 71
to rename. Because the substitution is one-for-one, the post-change `stages/` counts must equal these
exactly — a lower count means a missed site, a higher count means an invented one. `45` is the measured
pre-change `BOTH_PHASES_DONE` occurrence count across all five roots.
