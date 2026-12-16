# Brainstorm — 0064_02_apply-tdd-gate-and-test-entry

## Decision

Make ptp's apply stage consume the `tdd` key that `0064_01` landed, and give TDD evidence a durable
home. Three coordinated moves, all inside the two apply files, a new dogfooding script, the
stage-records spec, and the TDD skill's fixture:

1. **Conditional TDD invocation (Change 1).** Under `tdd: mandatory` the apply executor MUST load
   `ptp-test-driven-development` for any task touching executable code; under `advisory` the existing
   MAY is unchanged. `ptp-verification-before-completion` stays MAY regardless. The test-first
   sentence already in `agents/ptp-apply.md` step 3 is mirrored into `commands/apply.md` step 3, and the
   same `mandatory`/`advisory` conditional is threaded into both so the direct and workflow paths
   state one protocol.
2. **`tests` evidence array on the apply stage record (Change 2).** An optional per-task array, each
   entry either a `red`/`green` command pair or an `exempt: "prose contract"` + `reader` pair. Under
   `mandatory`, an executable-touching task with neither may not be checked `[x]`; the executor
   returns `stageReached: "blocked"` naming it. Under `advisory`, evidence is recorded when tests
   ran, never gated on. The returned JSON stays byte-identical; evidence lives only in the record.
3. **`scripts/ptp-test.js` project suite (Change 6).** Runs the four repo checks in order and exits
   non-zero on any failure, printing one summary line per step. The apply files point their final
   verification at it *only when the workspace root is the ptp repo itself* (dogfooding); a consuming
   project's generic path is untouched.

Plus fixtures: a `red-green-record-shape` `requires` assertion and an "advisory is not silence"
pressure test in the TDD skill's `behavior-tests.md`, made GREEN by a short `## Evidence` section
added to `ptp-test-driven-development/SKILL.md`.

## Alternatives considered

- **Thread the resolved `tdd` value in as a new agent Input vs. resolve it in-executor.** Adding a
  resolved Input to `agents/ptp-apply.md` would need an upstream (out-of-scope) file to resolve and
  pass it. Chosen: each apply entry point resolves `tdd` itself via `ptp-workspace`'s forgiving
  layered read (default `advisory`), keeping every edit inside the two in-scope apply files and
  adding no new spawn/return plumbing. Forgiving-default-`advisory` means zero behavior change when
  unset.
- **Where the `tests` array shape is specced.** Standalone `## ADDED` requirement (mirroring how
  `reviewTally` was added) plus a `## MODIFIED` of the vocabulary requirement to name `tests` in the
  apply optional set — rather than an ADDED-only delta that would leave the vocabulary requirement's
  enumerated apply-optional list stale. The `reviewTally` precedent both names the field in the
  vocabulary requirement and owns its full shape in a standalone requirement; `tests` follows it.
- **Gate reads the record vs. gate reads executor state.** The stage-records spec forbids any gate
  from *reading* `stages/apply.json`. So the `mandatory` block is enforced from the executor's own
  per-task knowledge at check-off time; the `tests` array only *records* that decision after the
  fact. This keeps the "stage entries other than code are strictly non-deciding" invariant intact.
- **`ptp-test.js` compact-lint step needs a change target.** `ptp-compact-lint.js` requires
  `--change`/`--path`. Chosen: `ptp-test.js` accepts an optional change id (positional / `--change` /
  `PTP_TEST_CHANGE`); the compact-lint step runs `--assume-contract=ptp-compact --change <id>` when
  one is supplied and is reported as skipped-non-fatal otherwise, so the apply executor passes the
  change it is applying and a standalone run still works.
- **Do not edit `ptp-test-driven-development/SKILL.md` (leave to slice 04).** Rejected: the new
  `requires` assertion binds SKILL.md body, so an unedited SKILL.md leaves the fixture permanently
  RED. Per the slice brief, the short `## Evidence` documentation is added here so the fixture is
  genuinely RED→GREEN; slice 04's `[prose-exempt: …]` edit layers on top.

## Assumptions

- The apply executor may perform the forgiving layered `tdd` read itself (it holds the workspace root
  plus Read/Bash/Skill); this is a config read, not a re-derivation of a parent-resolved Input, so it
  does not violate the "take each verbatim; never re-derive" Inputs rule.
- "Touches executable code" uses the exact boundary the TDD skill's prose-contract exemption already
  defines; the apply files reference that boundary rather than restating it.
- The ptp repo is detected by its `.claude-plugin/plugin.json` naming `ptp` (equivalently, the
  presence of `scripts/ptp-test.js`); only then is `ptp-test.js` the project suite.
- The 500-word skill budget (enforced by `scripts/ptp-skill-behavior-tests.js`, failing at `>= 500`)
  is at 496 today; the `## Evidence` addition needs an explicit `<!-- budget-exception: … -->` line
  with a stated reason (new normative content, not duplication), which the contract permits.
- Version bump (plugin.json / marketplace.json / README changelog) is owned by slice `0064_05` and is
  out of scope here; this slice ships no release bump.

## Plan (files, contracts, migration/rollback, test plan)

**Files touched**

- `agents/ptp-apply.md` — Task step 3 (thread the conditional into the test-first sentence), step 5
  (point the ptp-repo project suite at `ptp-test.js`), step 6 (the `tests` array in the JSON example
  + prose; the `mandatory` block), the MAY paragraph at line 67 (conditional TDD load). Return
  section unchanged.
- `commands/apply.md` — Subagent-responsibilities step 3 (mirror the test-first sentence + conditional),
  step 4 (ptp-repo project suite = `ptp-test.js`), step 5 Stage-record bullet (the `tests` array + the
  `mandatory` block). Return/relay unchanged.
- `scripts/ptp-test.js` — new; runs the four checks in order, one summary line each, non-zero on any
  failure, optional change id feeding the compact-lint step.
- `openspec/specs/stage-records/spec.md` — delta: MODIFIED vocabulary requirement (name `tests` in
  the apply optional set, apply-only) + ADDED `tests`-array requirement (shape, mandatory-record
  semantics, tolerant read, non-deciding).
- `skills/ptp-test-driven-development/behavior-tests.md` — new `red-green-record-shape` `requires`
  assertion + "advisory is not silence" pressure test.
- `skills/ptp-test-driven-development/SKILL.md` — short `## Evidence` section + `budget-exception` line.
- `README.md` — one line documenting `node scripts/ptp-test.js` near the `scripts/*.js` mentions.

**Contract changes** — apply stage-record schema gains optional apply-only `tests`; return contract
and `ptp-full-apply`'s halt-gate read (returned `stageReached` only) are unchanged.

**Migration / rollback** — additive and forgiving: an absent `tests` array and an unset `tdd` both
reproduce today's behavior exactly. Rollback is deletion of the new script + reverting the prose;
no data migration, no record version.

**Test plan** — prose edits verified by grep/pattern assertions (the prose-contract RED per the TDD
skill) and by `node scripts/ptp-skill-behavior-tests.js` for the fixture. `scripts/ptp-test.js` is
executable and gets a genuine RED→GREEN via a `tests/cli/ptp-test.json` command-case fixture run by
the fixture runner: the fixture asserts `--help`/usage exit 0 (a bounded, sibling-free path) and is
written before the script exists (RED), then the script makes it pass (GREEN). Whole-slice
verification: `node scripts/ptp-test.js` self-run and `npx -y openspec validate
0064_02_apply-tdd-gate-and-test-entry --strict`.
