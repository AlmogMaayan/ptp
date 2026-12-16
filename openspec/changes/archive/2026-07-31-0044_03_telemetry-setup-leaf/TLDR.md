# TLDR — 0044_03_telemetry-setup-leaf

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Move the *leaf-owned* half of the confirm-first `/ptp:telemetry setup` writer out
of the 3459-line `ptp-telemetry` monolith into its own skill and command — leaving behind the two
parts a converged sibling classified as substrate — while changing nothing about what `setup` writes,
asks, or refuses.

## What changes

- New skill `skills/ptp-telemetry-setup/SKILL.md` holds §13.1 (target file + tracked-file refusal),
  §13.3 (merge semantics), §13.4 (confirm-first ordering) and §13.5 (`setup-plan` / `setup-apply`).
  It opens with a `Substrate dependencies` anchor list.
- **Two things deliberately do *not* move**, because `0044_01_telemetry-substrate-core` — whose plan
  review has converged — classifies both as substrate: **§13.2**, the eight-key `env` table (two
  substrate rules gate on those keys), and **§22 in full including §22.3**, the Codex step. The leaf
  cites both by anchor. There is no §13.6.
- New command `/ptp:telemetry-setup` (`commands/telemetry-setup.md`), thin, takes no argument.
- The monolith's §13 becomes the **retained substrate stub** its sibling's LR-5 prescribes — heading
  and number kept, sentinel flipped to `class=substrate`, §13.2 kept verbatim beneath it, plus one
  pointer line. It is not a bare redirect: a reader landing there from a `§13.2` citation finds the
  key table itself.
- Of the **23** live `§13` citations, **7** are edited and **16** deliberately are not. The sink
  script's twelve are untouched under the sibling's standing executable exemption; the two citing
  §13.2 and the one citing `§13` from inside §22.3 are untouched because their targets stayed.
- `/ptp:telemetry`'s `setup` arm now dispatches to the new skill; the other six subcommands are
  untouched, and `/ptp:telemetry setup` keeps working exactly as before.
- `scripts/ptp-otel-sink.js` is **verified, not modified**: every `/ptp:telemetry setup` remediation
  string stays accurate, so none is changed.

## Surface area

**Files**
- `skills/ptp-telemetry-setup/SKILL.md` — added — holds `setup`'s leaf-owned methodology (§13.1,
  §13.3, §13.4, §13.5) plus a `Substrate dependencies` list.
- `commands/telemetry-setup.md` — added — the `/ptp:telemetry-setup` entry point.
- `skills/ptp-telemetry/SKILL.md` — modified — §13 becomes the retained substrate stub keeping §13.2;
  four `§13.4` citations converted. **§22 carries no diff hunk at all.**
- `commands/telemetry.md` — modified — `setup` arm re-targeted; two hard-rule bullets collapse to one.
- `skills/ptp-config/SKILL.md` — modified — one citation's skill name repointed.
- `skills/ptp-run-at-model/SKILL.md` — modified — **one** citation's skill name repointed; its §13.2
  citation, its `§15` citations, and its `/ptp:telemetry setup` strings are all untouched.
- `openspec/specs/telemetry/spec.md` — modified via delta — four ADDED requirements.
- `scripts/ptp-otel-sink.js` — unchanged — checked, deliberately not edited.

**Classes / components** — None.

**Methods / functions** — None. `scripts/ptp-otel-sink.js`'s `setupPlan`, `setupApply`,
`codexSetupPlan`, and `codexSetupApply` and their CLI verbs are unchanged.

**Models / data** — None. No config key, on-disk artifact, record shape, or file format changes. The
eight `env` keys and the consent record's seven managed keys are **not relocated at all** — both stay
in `skills/ptp-telemetry/SKILL.md`.
