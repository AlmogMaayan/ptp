# TLDR — 0057_09_ptp-tdd-and-systematic-debugging-skills

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add PTP's own `ptp-test-driven-development` and `ptp-systematic-debugging`
skills, plus a small fixture runner that proves their gates are still there, without rewiring any
caller yet.

## What changes

- New skill `ptp-test-driven-development`: RED → verify the expected failure → minimal GREEN →
  verify the suite → refactor, with tests scaled to behavior and risk and a bounded exemption for
  documentation- or prose-only changes.
- New skill `ptp-systematic-debugging`: reproduce → collect evidence → isolate the failing boundary →
  test one hypothesis → fix the root cause → regression check, recorded current-state-only with no
  investigation diary.
- Each skill ships a `behavior-tests.md` fixture with machine-checkable assertions and pressure-test
  scenarios (TDD shortcuts; symptom-level fixes that skip root cause).
- New shared runner `scripts/ptp-skill-behavior-tests.js` executes every fixture it discovers and
  fails loudly — including when it discovers none.
- Nothing calls the new skills yet; the existing `superpowers:*` invocations stay until `0057_11`.
- Known open question for the epic owner: sibling slice `0057_10` independently plans a second skill
  gate, `scripts/ptp-skill-pressure-check.js`, with a different (central-JSON, hardcoded-skill-list)
  corpus shape. The two are not interchangeable, so this slice's adopt-or-create check records the
  overlap for a dedupe decision instead of adopting or silently duplicating.

## Surface area

**Files** —
`skills/ptp-test-driven-development/SKILL.md` — added — the TDD gate;
`skills/ptp-test-driven-development/behavior-tests.md` — added — its assertions and pressure tests;
`skills/ptp-systematic-debugging/SKILL.md` — added — the debugging gate;
`skills/ptp-systematic-debugging/behavior-tests.md` — added — its assertions and pressure tests;
`scripts/ptp-skill-behavior-tests.js` — added — shared, content-agnostic fixture runner;
`openspec/changes/0057_09_.../` — added — planning artifacts and three spec deltas.

**Classes / components** — None.

**Methods / functions** — None public; the runner is a single-file script with internal helpers only.

**Models / data** — the `behavior-tests.md` fixture format: `skill`, `assertions[]`
(`id`, `kind` ∈ `requires` | `forbids` | `ordered`, `pattern` / `patterns`, `why`), and the
four-label pressure-test section shape.
