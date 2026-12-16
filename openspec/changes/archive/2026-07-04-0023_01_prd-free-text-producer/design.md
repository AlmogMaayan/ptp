# Design — 0023_01 · /ptp:prd free-text producer

This is a docs/contract change to the ptp plugin (two skill specs, one command doc, README). There is
no runtime source code — the "implementation" is authoring the contract precisely so downstream agents
executing `/ptp:prd` behave correctly. This file drills into the wiring and derivation order that the
edits must encode.

## Component map

| File | Role in this change |
|------|---------------------|
| `skills/ptp-prd/SKILL.md` | **Primary.** Owns the additive projection layer. Add the free-text branch, carve the "Empty result" rule, relax the "folder already exists" assumption in Relocate output + Inline fallback, add a Hard rule. |
| `skills/ptp-change-selector/SKILL.md` | §4 producer list + per-producer usage: add `/ptp:prd` (free-text case). §5 Role A: add `/ptp:prd` as a limited/hybrid producer; note it is a consumer/projector for selector forms. |
| `commands/prd.md` | Branch-safety: free-text branch naming from the summary; abort-precondition carve-out for free text. `argument-hint`: add free-text description. |
| `README.md` | Step-0 PRD section: describe the hybrid-producer capability. |

## Control flow (the decision the contract must encode)

```
/ptp:prd $ARGUMENTS
  │
  ├─ commands/prd.md (OUTER session, read-only):
  │    classify $ARGUMENTS:
  │      is it free text?  (non-empty AND no epic:/story: token AND != any existing folder name)
  │        ├─ YES → target = exactly ONE freshly-allocated epic (not yet allocated).
  │        │         • do NOT fire the "empty result → nothing-to-do" abort.
  │        │         • branch name (if on master) = ptp/<≤5-kebab-word summary of the free text>
  │        └─ NO  → existing path: project selector → set of epics.
  │                  • if that set is empty → nothing-to-do abort (unchanged).
  │                  • branch name (if on master) = ptp/epic-XXXX (single) or ptp/<summary> (multi/omit)
  │
  └─ ptp-prd skill (opus.high subagent, does the writes):
       classify raw $ARGUMENTS (§2 form + folder-match) BEFORE §3's unmatched-bare-id STOP
       │
       ├─ free-text branch (argument not epic:/story:/all AND matches no folder):
       │     desc  = ≤5 kebab words from $ARGUMENTS      (§4 desc rule)
       │     epic  = allocate via ptp-change-selector §4 (max active+archived prefix + 1)
       │     id    = XXXX_01_<desc>
       │     mkdir openspec/changes/<id>/                 ← folder does NOT pre-exist
       │     author PRD → openspec/changes/<id>/prd.md   (generate+relocate OR inline fallback)
       │
       └─ selector branch (unchanged): project → epics → author into each existing folder
```

## Key wiring / derivation-order invariants

1. **Detection order = folder-match before free-text.** The free-text branch is only entered *after*
   confirming the argument matches no existing folder. This preserves the consume path: a bare id that
   names a real folder still projects onto that folder's epic. Encode detection condition (c) as "does
   not exactly equal an existing active change folder name."

2. **Free-text detection precedes §3's bare-id STOP and the "Empty result" check.** In `ptp-prd`'s
   Selector→epic projection, the free-text branch must be classified from the raw argument *before*
   §3's unmatched-bare-id STOP would fire and *before* the "if the selector resolves to no active
   epics, report nothing-to-do" rule — otherwise free text (which base §3 resolution would turn into a
   bare-id STOP) would never reach the producer path. Order in the skill text: (§2 classify + folder
   match) → (free-text branch) → (§3 resolve / project) → (empty-result exit).

3. **Outer session does not allocate.** Allocation is a producer write concern; it lives in the
   subagent alongside folder creation and authoring. The outer session performs only read-only
   classification. This keeps the branch guard's "cheap read-only abort-precondition first" contract
   intact — no producer state is created before the branch is confirmed.

4. **Branch name ≠ folder name (and that's fine).** For free text, the branch slug is derived from the
   free-text summary at branch-guard time (epic not yet allocated); the folder desc is derived from the
   same free text by the same ≤5-kebab rule inside the subagent. They coincide, but the contract must
   not *require* equality — branch and folder are independent namespaces. (In the `/ptp:plan-multiple`
   context that spawned this change, HEAD is already on a feature branch, so the branch guard is a
   no-op and this naming path is exercised only when a user runs `/ptp:prd "<free text>"` from master.)

5. **Folder creation is the one new filesystem step.** Both authoring paths (relocate `prd:generate`
   output; inline fallback) currently assume `openspec/changes/<id>/` exists. For free text it does
   not. The free-text branch must `mkdir` it before either path writes `prd.md`. The skill text for
   Relocate output and Inline fallback should note: "for the free-text case the folder was created by
   the free-text branch; for the selector case it pre-exists."

6. **Context pre-load for a brand-new epic is expected to be thin/empty.** The epic has no prior
   `brainstorm.md`/`proposal.md` and no archived stories. The pre-load step runs unconditionally and
   simply yields little context — the inline fallback / `prd:generate` then author primarily from the
   free-text description itself. Document this as expected, not an error.

## Spec-delta shape

Two capabilities receive `## ADDED Requirements` deltas (base specs are not modified — the prior
`prd-authoring` requirements live in the still-active 0019_01 change, so additive requirements are the
correct, validate-clean choice):

- `prd-authoring` — the free-text producer behavior: detection precedence, allocation via §4, folder
  creation, authoring into the new folder, and the carve-out of the empty-result rule.
- `change-selector` — `/ptp:prd` as a limited/hybrid producer and the precedence rule that a
  folder-matching bare id still consumes (producers may reinterpret an unresolvable bare id as free
  text; consumers still STOP).

## Testing / verification approach

There is no executable test surface (contract docs). Verification is by re-reading the edited contract
for internal consistency and running `openspec validate --strict`:

- Confirm the free-text detection condition is stated identically in `ptp-prd` and `commands/prd.md`.
- Confirm the "Empty result" wording in `ptp-prd` and the abort-precondition in `commands/prd.md` both
  explicitly exclude free text.
- Confirm `ptp-change-selector` §4 and §5 both name `/ptp:prd` and agree on "producer only for free
  text."
- Confirm README Step-0 PRD matches the new capability.
- `npx -y openspec validate 0023_01_prd-free-text-producer --strict` passes.

## Rollback

Single-commit revert restores the prior behavior (free text → STOP `"no change <id>"`). No data
migration, no persisted state, no consumer-facing change to undo.
