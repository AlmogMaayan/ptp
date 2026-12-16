## ADDED Requirements

### Requirement: An obligation whose subject is the composed value binds the value and not the whole argument

An obligation whose subject is the composed **value** SHALL bind that value and SHALL NOT bind the whole
argument that carries it.

The shell-invocation contract states that on the GraphQL passthrough the **whole variable argument** —
spelled `name=value` — is the one argument the composed body's emission obligations govern. That statement
SHALL be read as binding the obligations whose subject **is the argv encoding**, and SHALL NOT be read as
binding an obligation whose subject is the composed **value** itself.

**Where an obligation's subject is the composed value rather than its argv encoding, its subject on the
passthrough SHALL be the value portion after the first `=`, and SHALL NOT be the whole `name=value`
element.** An argument spelled `body=` is a **present, non-empty argument whose value is empty**, so
reading a presence-or-integrity obligation over the element rather than over the value would satisfy that
obligation on **precisely the input it exists to reject**.

**This rule SHALL fix the obligation's subject and SHALL NOT decide its outcome.** Whether a given value
passes or refuses is the obligation's own question, answered in its normative home; this contract only
determines **what the obligation is asked about** on this route. In particular, an empty value portion
SHALL NOT be refused **by this rule** — a value that was composed empty passes on this route exactly as it
does on any other, and a value that fails does so on the obligation's terms rather than on its argv
spelling.

This SHALL be recorded as an **application of the existing rule** that a `name=value` argument's value is
everything after the first `=`, and SHALL NOT be recorded as a new obligation, as a per-route obligation,
or as a restatement of the obligations themselves. The obligations' **single normative home SHALL remain
the write path's own statement of them**, and this contract SHALL continue to bind them **by reference**,
neither restating nor renumbering them.

The rule that **no obligation is added for either route** SHALL remain true and SHALL be stated as the
**per-route** prohibition it has always been: it forbids one route acquiring an obligation the other does
not have, and SHALL NOT be read as constraining how many obligations the home states.

#### Scenario: An empty value on the passthrough is judged on its value, not on its argument prefix

- **WHEN** a presence-or-integrity obligation is evaluated for a value passed on the GraphQL passthrough
  as a `name=value` argument whose value portion is empty, and a **non-empty** value was composed
- **THEN** the obligation is evaluated over the value portion after the first `=` rather than over the
  whole element, it fails on the obligation's own terms, and the operation refuses before dispatch — the
  non-empty `name=` prefix never satisfying it

#### Scenario: A composed-empty value on the passthrough is not refused by this rule

- **WHEN** the same obligation is evaluated for a value whose value portion is empty and which the
  operation composed empty
- **THEN** the obligation is still evaluated over the value portion rather than the whole element, and
  this contract's subject rule contributes no refusal — the outcome being the obligation's own, decided in
  its normative home

#### Scenario: The count of obligations changing does not add a per-route obligation

- **WHEN** the obligations' normative home states a further obligation binding every route identically
- **THEN** this contract's citation reflects the new count, the *no obligation added for either route*
  rule remains true, and this contract still neither restates nor renumbers the obligations
