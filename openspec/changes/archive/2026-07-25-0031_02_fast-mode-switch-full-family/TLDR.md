# TLDR — 0031_02_fast-mode-switch-full-family

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Make the workflow-backed `full` family (`/ptp:full`, `/ptp:full-apply`,
`/ptp:full-plan`) honor the `fast:on` / `fast:off` switch defined by slice `0031_01` — parsed once in the
outer session, preflighted and announced once per invocation, handed downstream as a resolved boolean, and
threaded into `workflows/ptp-full-apply.js` as a top-level `fast` arg that adds an Opus-only informational
note to the apply/review prompts.

## What changes

- All three `full`-family commands parse-and-strip `fast:` in the outer session — after the `codex.mode`
  abort, before selector/request/branch handling — and STOP on an invalid or duplicated candidate.
- The fast-mode preflight and its announcement run exactly **once per invocation that resolves `fast:on`**,
  never per slice or story; an absent candidate or `fast:off` runs no preflight at all.
- `skills/ptp-full` and `skills/ptp-full-apply` gain a `fast` input (resolved boolean, default `false`)
  consumed without re-parsing; `ptp-full` holds the one value across both phases. Nothing is threaded into
  `plan-multiple` / `review-plan-full` — the outer session keeps the posture and hands them stripped text.
- Workflow launch becomes `args: { stories, fast }` (top-level, not per story); the script reads
  `=== true`, so an absent arg means off and old launches are byte-identical.
- `fastNote()` is appended to the apply prompt only when the story's model is `opus`, and to the review
  prompt whenever fast is on; the per-story log line records the posture.
- Both agent definitions document the note as informational; `APPLY_SCHEMA` / `REVIEW_SCHEMA` and the
  convergence gates are unchanged.
- README caveat removed + one `0.2.4` version-history row; both manifests bumped `0.2.3` → `0.2.4`.

## Surface area

- **Files**
  - `commands/full.md` — modified — `fast:` precondition, both phases receive the resolved boolean.
  - `commands/full-apply.md` — modified — `fast:` precondition + `args: { stories, fast }` launch.
  - `commands/full-plan.md` — modified — `fast:` precondition; posture retained in the outer session, stripped
    text delegated.
  - `skills/ptp-full/SKILL.md` — modified — `fast` input held across both phases.
  - `skills/ptp-full-apply/SKILL.md` — modified — `fast` input, arg shape, resume note.
  - `workflows/ptp-full-apply.js` — modified — `fast` read, `fastNote()`, two prompt conditions, log line.
  - `agents/ptp-apply.md` — modified — informational fast-mode subsection.
  - `agents/ptp-review.md` — modified — informational fast-mode subsection.
  - `README.md` — modified — switch section updated, `0.2.4` version-history row.
  - `.claude-plugin/plugin.json` — modified — version `0.2.3` → `0.2.4`.
  - `.claude-plugin/marketplace.json` — modified — version kept equal at `0.2.4`.
  - `openspec/changes/0031_02_fast-mode-switch-full-family/specs/fast-mode/spec.md` — added — new capability
    with the full-family propagation requirements.
- **Classes / components** — None.
- **Methods / functions** — `fastNote()` — added in `workflows/ptp-full-apply.js`, returns one informational
  prompt line (sibling of the existing `effortDirective()`).
- **Models / data** — Workflow args gain a top-level `fast` boolean (absent → off). `args.stories` entries,
  `APPLY_SCHEMA`, and `REVIEW_SCHEMA` are unchanged; no config key and no persisted state added.
