## ADDED Requirements

### Requirement: No active runtime surface invokes a Superpowers skill

Every PTP capability previously borrowed from the Superpowers plugin SHALL be invoked as its PTP-owned
replacement: `superpowers:brainstorming` → `ptp-brainstorming`, `superpowers:writing-plans` →
`ptp-writing-plans`, `superpowers:test-driven-development` → `ptp-test-driven-development`,
`superpowers:systematic-debugging` → `ptp-systematic-debugging`, `superpowers:requesting-code-review` →
`ptp-requesting-code-review`, `superpowers:receiving-code-review` → `ptp-receiving-code-review`, and
`superpowers:verification-before-completion` → `ptp-verification-before-completion`.

No file under `commands/`, `agents/`, `skills/`, `workflows/`, `scripts/`, `README.md`, or
`.claude-plugin/` SHALL contain the invocation token `superpowers:`, with exactly one admitted
exception: the migration note's citation of `superpowers:using-superpowers`, which names the skill an
independently installed plugin's own `SessionStart` hook can inject. That citation is a statement of
fact about another plugin, not a PTP invocation, and the `plugin-docs` and `superpowers-migration`
requirements added by `0057_07` require it to be present. The gate that proves the rule SHALL therefore
be the single command

```
! grep -rno "superpowers:[a-z-]*" commands agents skills workflows scripts README.md .claude-plugin | grep -v ":superpowers:using-superpowers$"
```

whose pass condition is no match. Four properties of that command are normative, not incidental:

1. **It searches the invocation token, not the word.** `Superpowers` is legitimately used by the migration
   note and by the legacy-tolerance clauses, so the gate SHALL match `superpowers:` and SHALL NOT be
   widened to the bare word.
2. **It filters tokens, not lines.** `grep -o` emits one `file:line:token` per occurrence and the filter
   anchors on the admitted token. A line-level `grep -v` SHALL NOT be used: it would suppress a whole line
   and hide a forbidden invocation that happened to share it with the citation, defeating the
   exactly-one-exception rule this requirement states.
3. **It exits `0` when it passes.** A `grep -v` that selects nothing exits **1**, so the unnegated pipeline
   would report failure exactly when the migration is complete. The leading `!` makes the gate an
   exit-status-safe inversion that every caller can run as a pass/fail command without reinterpreting its
   status.
4. **It is paired with a positive assertion.** The filter proves only the absence of every other token, so
   it SHALL be accompanied by an assertion that the admitted citation is present exactly once in the
   migration note. The gate alone would pass equally if that citation had been deleted or duplicated, and
   "exactly one admitted exception" is a claim about both directions.

The gate SHALL NOT be widened to any path holding history: archived changes under
`openspec/changes/archive/` and the README changelog table SHALL NOT be rewritten by this migration.

A call site SHALL NOT name a `ptp-*` replacement skill that has no `SKILL.md`, so a rewiring performed
before its replacement exists is a defect rather than a silent no-op.

#### Scenario: The invocation gate passes

- **WHEN** the gate command is run against the repository after the migration
- **THEN** it reports no match, the only `superpowers:` occurrence in an active file being the filtered `superpowers:using-superpowers` citation in the migration note, and every rewired call site names a `ptp-*` skill whose `SKILL.md` exists

#### Scenario: History is left intact

- **WHEN** the repository is searched for `superpowers:` under `openspec/changes/archive/`, and the README changelog rows are read
- **THEN** matches remain in the archive and the changelog rows still name the Superpowers plugin, and the migration is still considered complete, because those paths record what happened rather than what runs

### Requirement: The main-phase identity is `ptp` and readers accept the legacy literal

A `reviewers` member SHALL name a review **phase**, identified by the skill set that governs it, and SHALL
NOT name the agent that filled the role: `roles.main` decides which agent runs the main phase, so a value
naming the agent would differ between the two `roles.main` directions while the phases do not. The agent
that filled each role is carried separately, in the workflow result's `mainAgent` and `reviewerAgent`
fields.

The identity written for the main review phase SHALL therefore be the literal `ptp` — in the `reviewer`
argument passed to `ptp-review-loop`, in the `reviewers` members of every stage record, and in the
terminal and skip labels that name the main phase — in either `roles.main` direction.

Every reader SHALL accept the legacy literal `superpowers` as naming the same identity as `ptp`. A
record carrying the legacy value SHALL be read, rendered, and evaluated exactly as its `ptp` equivalent,
and SHALL NOT be treated as unknown, out-of-domain, or semantically odd.

The migration SHALL be one-way: a writer SHALL emit `ptp` only, and no reader, status command, or archive
step SHALL rewrite, normalize in place, or delete a stored legacy value.

This capability is the single owner of the alias. Another capability MAY restate it only where a reader
implementing that capability alone would otherwise fail silently; such a restatement SHALL be identical
in meaning and SHALL cite this capability.

#### Scenario: A new record names the new identity

- **WHEN** a review loop writes a stage record after the migration
- **THEN** its `reviewers` array carries `"ptp"` for the main phase and never `"superpowers"`

#### Scenario: The phase identity does not move with `roles.main`

- **WHEN** a two-phase run completes with `roles.main = codex`, so the main phase was run by the Codex agent
- **THEN** the record's `reviewers` still carries `"ptp"` for the main phase, that value naming the phase rather than the agent, and the agent that filled the role is reported through `mainAgent` instead

#### Scenario: An old record keeps its meaning

- **WHEN** any reader encounters a stage record whose `reviewers` array contains `"superpowers"`
- **THEN** it is read as `"ptp"`, the record retains whatever authority it had before the migration, and the stored file is left unmodified

### Requirement: Review result fields are role-named and legacy results stay readable

The workflow review agent's structured result SHALL name its fix counts by role — `mainFixes` and
`reviewerFixes` — rather than by agent, and SHALL carry the agent that filled each role in the separate
`mainAgent` and `reviewerAgent` fields, so renaming loses no information.

The four fields being independently optional, precedence SHALL be per role and not per pair: for each role
the reader SHALL prefer the role-named field when it is present and fall back to that role's legacy field
otherwise, so a mixed result (one role role-named, the other legacy) is read correctly rather than being
undefined. A result carrying only the legacy `superpowersFixes`/`codexFixes` pair SHALL be read by mapping
`superpowersFixes` onto `mainFixes` and `codexFixes` onto `reviewerFixes`, with `mainAgent` read as
`claude` and `reviewerAgent` as `codex` — the pairing `roles.main`'s default implies. Those agent values
SHALL be marked **inferred** rather than recorded, the agent-named fields not predating `roles.main`; the
mapped counts are exact either way. Unknown SHALL be decided per role, not per pair: for a role whose
role-named field and corresponding legacy field are both absent, that role's count SHALL be reported as
unknown independently of whether the other role resolved, and `0` SHALL NOT stand in for an absent value.

#### Scenario: A mixed result resolves each role on its own field

- **WHEN** a stored workflow review result carries one role's role-named field and the other role's legacy field
- **THEN** each role is resolved on its own field — role-named preferred, legacy as that role's fallback — and neither role is reported as unknown merely because the other role used the other naming

#### Scenario: A legacy result is read, not rejected

- **WHEN** a stored workflow review result carries `superpowersFixes` and `codexFixes` only
- **THEN** its counts are reported under the role-named fields with the agents named, and no count renders as `0` because of the rename

### Requirement: The documented dependency surface names no Superpowers requirement

`README.md` SHALL NOT list the Superpowers plugin as an installation prerequisite and SHALL NOT state
that PTP falls back to inline work when Superpowers is absent. `.claude-plugin/plugin.json` SHALL NOT
carry `superpowers` in `keywords`, and its `description` SHALL name the components PTP actually composes
— OpenSpec and Codex. Command descriptions, agent prose, workflow prose, and the `codex.mode` option text
SHALL describe the always-running phase as the main phase and its degraded mode as main-only, rather than
as the Superpowers phase or a Superpowers-only run.

In the **current-state** user-facing documentation — the prose describing what PTP is, requires, and does
today — Superpowers SHALL be named in exactly one place: the migration note stating that conflict-free PTP
operation requires the plugin absent or disabled, and that an installed plugin's own `SessionStart` hook
remains outside PTP's reach. Historical prose is outside that count: the preserved README changelog rows
naming Superpowers are a record of past releases, not a current-state claim, and SHALL NOT be rewritten to
satisfy this rule. Removing PTP's invocations SHALL
NOT be documented as a guarantee that no agent ever invokes a Superpowers skill.

#### Scenario: The prerequisites describe an independent plugin

- **WHEN** the README prerequisite table and the plugin manifest are read after the migration
- **THEN** neither requires or advertises Superpowers, the manifest's composed-with wording names OpenSpec and Codex, and the migration note is still present with its `SessionStart` caveat

#### Scenario: The degraded Codex mode is named by role

- **WHEN** `codex.mode` resolves to `off`, or to `auto` with the `codex` CLI absent
- **THEN** the reported skip names a main-only run rather than a Superpowers-only run, the behavior being unchanged

### Requirement: PTP's independence from Superpowers is demonstrated, not assumed

Completion of the migration SHALL require both the static invocation gate and an executed end-to-end PTP
run — one planning path and one review path — performed with the PTP-owned skills and loading no
Superpowers file. The end-to-end run SHALL be performed and verified by the implementing agent unaided,
on a throwaway change id that is deleted afterwards, leaving no residue.

A claim that PTP runs where Superpowers is not installed SHALL rest on those two checks. Where confirming
the claim requires changing which plugins are installed on an operator's machine — an action no agent
performs or observes — that confirmation SHALL be recorded as a stated success criterion rather than as a
task checkbox.

#### Scenario: The independence claim is backed by evidence

- **WHEN** the migration is reported complete
- **THEN** the static gate has passed and an end-to-end planning and review run has completed using only PTP-owned skills, with the throwaway change folder removed
