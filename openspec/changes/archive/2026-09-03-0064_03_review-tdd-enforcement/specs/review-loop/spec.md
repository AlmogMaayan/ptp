## MODIFIED Requirements

### Requirement: The manual-check drop carves out findings whose subject is a banned manual task in tasks.md

The review loop's per-iteration manual-check / tests-required drop (step `(c1)`) SHALL NOT drop a
finding when **both** of the following hold:

1. the finding's **subject** is a task line inside the change's own `tasks.md` that the
   `tasks-authoring` capability bans — the offending task text being quoted as evidence; **and**
2. the finding's **remedy** is a concrete edit to that same `tasks.md` — replacing the offending task
   with one the implementing agent can perform or, where no automated equivalent exists, relocating
   its intent out of `tasks.md` as the `tasks-authoring` capability's substitute-then-relocate rule
   directs. The remedy SHALL NOT be stated as bare deletion: `tasks-authoring` forbids silently
   dropping a verification intent, and this requirement SHALL NOT be read as licensing it.

Both conditions SHALL be required; either one alone SHALL NOT exempt a finding from the drop. The
banned task shapes SHALL be referenced from the `tasks-authoring` capability and SHALL NOT be
re-enumerated by the review loop, so the two cannot drift.

The drop SHALL be stated as keying on what a finding asks the reviewer **to do**, never on which
words appear in the finding's text. A finding satisfying the two conditions above therefore survives
`(c1)` even though its quoted evidence contains manual-check vocabulary, because its remedy is an
artifact edit rather than a request that a human go check something.

The pre-existing drops SHALL be unchanged: a suggestion whose only remedy is a manual check
(`manually verify`, `needs manual QA`, `manual check required`, `verify by hand`) with no defect
pointer SHALL still be dropped, and a suggestion whose only remedy is a missing test (`should be
covered by a test`, `add a regression test`, `test required`, `needs a test`) with no defect
pointer SHALL still be dropped, **subject to the `tdd=mandatory` narrowing stated below**. The
existing carve-out for a finding that names a concrete code or artifact
defect **and** additionally mentions a missing test SHALL remain in force alongside this one.

Under the `tdd` enforcement key resolving `mandatory` — the top-level key `["tdd"]`, an enum of
`advisory | mandatory` defaulting to `advisory`, read through the forgiving layered contract
`ptp-workspace` owns and whose validity `ptp-test-driven-development` owns — the missing-test drop
SHALL be **narrowed**: a finding that cites a **specific spec requirement**, naming **both** the
requirement's spec file (a `…/spec.md` path) **and** the requirement's name or title (a
`Requirement: <name>` pointer, for example `openspec/specs/foo/spec.md`'s `Requirement: Bar`), and
observes that no test covers it, SHALL NOT be dropped by `(c1)`, because the spec-requirement
pointer is a concrete defect pointer rather than a bare request for more tests. A finding whose only
remedy is a vague `needs more tests` / `should be covered by a test` with **no** such
spec-requirement pointer SHALL still be dropped exactly as above. Under `tdd` resolving `advisory`
— including an unset key and every unrecognized value degrading to `advisory` — `(c1)` SHALL behave
**byte-identically** to its pre-`tdd` behavior: this narrowing SHALL add no carve-out and change no
drop. The resolved `tdd` value SHALL be read **once** at the start of the pass, alongside
`MIN_SEVERITY`, and held fixed for the pass; an absent or unreadable value SHALL degrade to
`advisory` without stopping the review. The discriminator SHALL live entirely in the finding text —
the spec-file path and the requirement name it names — so both the main-agent review loop and the
closed-book Codex reviewer reach the same drop decision without opening any file.

This requirement SHALL be a deliberate later amendment to the filter's boundary. The clause in
`Requirement: Review-loop convergence threshold resolved from review.minSeverity` stating that the
manual-check / tests-required filter "SHALL otherwise be unchanged" SHALL be read as scoped to that
requirement's own change — it asserts that introducing the severity threshold altered nothing else —
and SHALL NOT be read as forbidding this amendment.

Surviving `(c1)` SHALL NOT exempt a finding from the severity partition `(c2)`: a carved-out finding
SHALL be ranked against the resolved `MIN_SEVERITY` like any other surviving finding, and MAY
therefore land in the below-threshold bucket.

The carve-out SHALL be stated wherever the two-part Filter is restated for an agent, and every such
restatement SHALL state the same test. Where a single document restates the Filter for more than one
review phase, the later phase SHALL carry the carve-out **by reference** to the earlier phase rather
than re-enumerating it, so the phases cannot drift.

A one-line summary that states only that a manual-check or missing-test remediation does not count
toward convergence, without enumerating the Filter's two parts, SHALL NOT count as such a
restatement: it remains true under the carve-out — a banned-manual-task finding's remediation is an
artifact edit, not a manual check — and SHALL NOT be required to carry the carve-out.

The step lettering and the `(c1)`/`(c2)` sub-numbering SHALL be preserved, so existing
cross-references to a step by letter continue to name the same step. The iteration cap, the rejection
carry-over mechanism, the stable-key schema, the severity partition, the below-threshold bucket, the
per-kind dispatch, the fix-pass rules, and the verification step SHALL be unchanged by this
requirement.

#### Scenario: A banned manual task in tasks.md is reported and survives the drop

- **WHEN** a review pass returns a finding stating that task 4 of the change's `tasks.md` reads
  `- [ ] Manually verify the receiver comes up`, which the `tasks-authoring` capability bans, and
  whose suggested remedy is to replace that task with an automatable one (or, absent an automated
  equivalent, to relocate its intent as `tasks-authoring` directs — never to delete it outright)
- **THEN** step `(c1)` SHALL NOT drop the finding
- **AND** the finding SHALL continue to the severity partition `(c2)` and, if in scope, to carry-over,
  confirmation, the fix pass, and the convergence count like any other artifact finding

#### Scenario: A pure manual-check suggestion is still dropped

- **WHEN** a review pass returns a finding whose only suggested remedy is `manually verify that the
  receiver comes up`, with no defect pointer and no task line in `tasks.md` as its subject
- **THEN** step `(c1)` SHALL drop the finding exactly as before
- **AND** the finding SHALL NOT count against convergence, SHALL NOT trigger a fix pass, and SHALL
  NOT additionally be reported as below threshold

#### Scenario: A pure tests-required suggestion against tasks.md is still dropped

- **WHEN** a review pass returns a finding suggesting only that the change's `tasks.md` should gain a
  task adding a regression test, with no banned manual task line as its subject
- **THEN** step `(c1)` SHALL drop the finding exactly as before, the citation of `tasks.md` alone not
  satisfying the carve-out's first condition

#### Scenario: A carved-out finding is still subject to the severity threshold

- **WHEN** a finding survives `(c1)` under the carve-out and the resolved `MIN_SEVERITY` is `high`
  while the finding is labelled `Low`
- **THEN** the finding SHALL be placed in the below-threshold bucket by `(c2)`
- **AND** it SHALL be reported there rather than confirmed, fixed, or counted toward convergence

#### Scenario: Restatements state the same test and the later phase defers to the earlier

- **WHEN** a document restates the two-part Filter for a first and a second review phase
- **THEN** the first phase's restatement SHALL state the carve-out with both of its conditions
- **AND** the second phase's restatement SHALL name the carve-out and carry it by reference to the
  first phase rather than re-enumerating it

#### Scenario: Under tdd=mandatory a finding citing a specific spec requirement survives the tests-required drop

- **WHEN** `tdd` resolves `mandatory` and a review pass returns a finding stating that the diff
  implements `openspec/specs/foo/spec.md`'s `Requirement: Bar` but that no test covers it, its only
  remedy being to add that test
- **THEN** step `(c1)` SHALL NOT drop the finding, because it names both the requirement's spec file
  and its requirement name
- **AND** the finding SHALL continue to the severity partition `(c2)` like any other surviving finding

#### Scenario: Under tdd=mandatory a vague tests-required finding with no requirement pointer is still dropped

- **WHEN** `tdd` resolves `mandatory` and a review pass returns a finding whose only remedy is
  `this should be covered by a test`, naming no spec file and no `Requirement: <name>` pointer
- **THEN** step `(c1)` SHALL drop the finding exactly as under `advisory`, the narrowing not applying
  to a finding that carries no spec-requirement pointer

#### Scenario: Under tdd=advisory the tests-required drop is byte-identical to today

- **WHEN** `tdd` resolves `advisory` — including an unset key or a value degrading to `advisory` —
  and a review pass returns a finding citing `openspec/specs/foo/spec.md`'s `Requirement: Bar` whose
  only remedy is to add a missing test
- **THEN** step `(c1)` SHALL drop the finding exactly as it did before the `tdd` key existed, the
  narrowing being inert under `advisory`
