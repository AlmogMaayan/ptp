# telemetry — spec delta for 0044_03_telemetry-setup-leaf

## ADDED Requirements

### Requirement: The leaf-owned half of the setup writer lives in a dedicated skill

`setup`'s **leaf-owned** methodology SHALL live in a dedicated skill at
`skills/ptp-telemetry-setup/SKILL.md`, and `skills/ptp-telemetry/SKILL.md` SHALL NOT hold it. That
skill SHALL carry, in full, the material that was `ptp-telemetry` §13.1, §13.3, §13.4 and §13.5: the
target file and the already-tracked refusal, the merge semantics, the confirm-first ordering across
the credential and both `.gitignore` files, and the `setup-plan` / `setup-apply` invocations.

**`ptp-telemetry` §13.2 — the exactly-eight-key `env` block and the credential row's redaction — SHALL
NOT be moved.** It is classified `class=substrate` (anchor `telemetry-env-keys`) because substrate
rules depend on it: the OTel→column mapping populates the Bash-command field only when
`OTEL_LOG_TOOL_DETAILS` is set, and the auto-start preamble's gate is over those keys. A substrate
rule SHALL NOT depend on a leaf statement, so the key table SHALL remain in
`skills/ptp-telemetry/SKILL.md` and the leaf SHALL cite it rather than reproduce it.

The skill SHALL **retain `ptp-telemetry` §13's subsection numbering**, so that every existing `§13.x`
cross-reference — in `scripts/ptp-otel-sink.js`, in `skills/ptp-telemetry/SKILL.md`, in
`skills/ptp-config/SKILL.md`, and in `skills/ptp-run-at-model/SKILL.md` — continues to resolve. Its
numbered subsections SHALL therefore be exactly `13.1`, `13.3`, `13.4`, `13.5`, and the skill SHALL
state both that the numbering is retained for that reason and that `13.2` is absent because it is
substrate.

The skill SHALL open with a **`Substrate dependencies` list** naming every anchor it relies on, and
SHALL restate no substrate statement, citing the anchor instead. A citation from the leaf to
`skills/ptp-telemetry/SKILL.md` SHALL name the anchor rather than the bare section number.

A citation whose target **moves** SHALL have its skill name repointed to `ptp-telemetry-setup` with
its anchor id unchanged; this applies to `skills/ptp-config/SKILL.md` and to the `setup`-definition
citation in `skills/ptp-run-at-model/SKILL.md`. A citation whose target **stays** SHALL NOT be
redirected — in particular the eight-key citation in `skills/ptp-run-at-model/SKILL.md`, which names
§13.2, and the auto-start-preamble citations, which name §15.

A citation **inside `skills/ptp-telemetry/SKILL.md`** whose target this change moves out of that file
SHALL likewise be converted from the bare `§13.4` form to the anchor form naming
`ptp-telemetry-setup`, because extraction is what makes it cross-file. This applies to **all four**
such pointers — the two in substrate sections, the one in the `## Hard rules` block, and the one
inside the retained §13.2. A citation inside that same file whose target **stays** SHALL NOT be
converted and SHALL keep the bare `§N` form: the two naming §13.2, and the one naming `§13` from
inside the Codex telemetry section, whose targets the retained stub keeps live in the file.

`skills/ptp-telemetry/SKILL.md` SHALL retain a `## 13.` heading as a **substrate stub**: its heading
and number kept, its anchor sentinel `class=substrate`, `### 13.2` present beneath it, and a single
added line naming `skills/ptp-telemetry-setup/SKILL.md` and its retained numbering. §13.2's eight-row
table SHALL be byte-identical and its prose SHALL be unchanged in substance; its sole permitted
difference is that its internal citation to §13.4 — a section that leaves — SHALL be converted to the
anchor form naming `ptp-telemetry-setup`, exactly as every other pointer whose target this change
moves. Beyond
§13.2 and that one line, the stub SHALL NOT restate the write ordering, the merge semantics, or any
refusal path, because a summarizing stub is a second source of truth for a security-relevant
procedure. Retaining the heading keeps the monolith's numbering contiguous and prevents §13.2 from
being orphaned, and sections `§14`–`§23` SHALL NOT be renumbered by this change.

`skills/ptp-telemetry/SKILL.md`'s existing `## Hard rules` bullet stating that `/ptp:telemetry setup`
is the only ptp step permitted to write a Claude Code setting SHALL be preserved, because it names the
command rather than the section, and the command remains valid.

#### Scenario: The leaf-owned methodology is in the leaf and not in the monolith

- **WHEN** `skills/ptp-telemetry-setup/SKILL.md` and `skills/ptp-telemetry/SKILL.md` are read after
  this change
- **THEN** the merge semantics, the four-step write ordering, and the `setup-plan` / `setup-apply`
  invocation block are **defined** in the leaf and defined in the monolith nowhere — the monolith
  retaining only pointers to them (the §2.1, §9.4 and `## Hard rules` citations of §13.4, each an
  ordering *constraint* that cites the procedure rather than restating it) and §13.2's pre-existing
  mention of the two verb names, none of which is a second definition

#### Scenario: The eight-key block stays in the substrate

- **WHEN** the repository is searched for `CLAUDE_CODE_ENABLE_TELEMETRY` after this change
- **THEN** the eight-row `env` key table is found in `skills/ptp-telemetry/SKILL.md` §13.2 and in no
  other prose file, `skills/ptp-telemetry-setup/SKILL.md` cites the `telemetry-env-keys` anchor
  instead of holding a copy, and the only other match is `scripts/ptp-otel-sink.js`'s unchanged key
  constants

#### Scenario: The monolith's section 13 is a substrate stub, not a bare redirect

- **WHEN** `skills/ptp-telemetry/SKILL.md` §13 is read
- **THEN** its `## 13.` heading is present with an anchor sentinel classifying it substrate, `### 13.2`
  is present beneath it with its eight-row table byte-identical, and one added line names
  `skills/ptp-telemetry-setup/SKILL.md` and its retained numbering — while `### 13.1`, `### 13.3`,
  `### 13.4` and `### 13.5` are absent, and no ordering, merge semantics, or refusal path is restated

#### Scenario: The leaf declares what it depends on

- **WHEN** `skills/ptp-telemetry-setup/SKILL.md` is read after this change
- **THEN** it opens with a `Substrate dependencies` list naming every `ptp-telemetry` anchor it
  relies on — including `telemetry-env-keys` and `codex-consent-record`, the two its procedure
  depends on rather than merely offers as context — and every cross-file citation in the file uses
  that anchor form

#### Scenario: Existing section references still resolve

- **WHEN** any `§13.x` reference in `scripts/ptp-otel-sink.js`, `skills/ptp-telemetry/SKILL.md`,
  `skills/ptp-config/SKILL.md`, or `skills/ptp-run-at-model/SKILL.md` is followed after this change
- **THEN** a reference to §13.2 reaches the retained substrate stub and finds the key table itself,
  and a reference to §13.1, §13.3, §13.4 or §13.5 reaches the corresponding subsection of
  `skills/ptp-telemetry-setup/SKILL.md` either directly or by way of that stub — and no reference
  reaches missing content

#### Scenario: Only the citations whose target moved are repointed

- **WHEN** `skills/ptp-run-at-model/SKILL.md`'s never-write-a-Claude-Code-setting bullet is read after
  this change
- **THEN** it names `ptp-telemetry-setup` for the §13 definition of `setup`, still names
  `ptp-telemetry` for the §13.2 key set because that section did not move, and still names
  `ptp-telemetry` for the `§15` auto-start preamble

#### Scenario: Only the in-file pointers the extraction made cross-file are converted

- **WHEN** every `§13` citation inside `skills/ptp-telemetry/SKILL.md` is examined after this change
- **THEN** exactly the four targeting §13.4 — in §2.1, in §9.4, inside the retained §13.2, and in the
  `## Hard rules` block — name `ptp-telemetry-setup` in the anchor form, and the three whose targets
  stayed in the file (the two naming §13.2 and the one naming `§13` from inside the Codex telemetry
  section) are byte-unchanged in their bare `§N` form

#### Scenario: Sections after 13 keep their numbers

- **WHEN** `skills/ptp-telemetry/SKILL.md` is read after this change
- **THEN** `## 12`, `## 13`, and `## 14` are still consecutive and no section from `§14` to `§23` has
  been renumbered

### Requirement: setup is reachable by two equivalent entry points and by no automatic path

ptp SHALL provide a dedicated command `commands/telemetry-setup.md` (`/ptp:telemetry-setup`) that
invokes the `ptp-telemetry-setup` skill, and `commands/telemetry.md`'s `setup` dispatch arm SHALL
invoke that same skill rather than `ptp-telemetry`. The two entry points SHALL be **behaviorally
identical** — the same confirmation prompts, the same rendered diff, the same writes in the same
order, and the same refusal paths — because they resolve to one methodology document.

`commands/telemetry.md` SHALL continue to accept and enumerate **seven** subcommands, and SHALL
continue to route `status`, `report`, `analyze`, `start`, `stop`, and `export` to the `ptp-telemetry`
skill. Only the `setup` arm's target changes.

`/ptp:telemetry-setup` SHALL take **no argument**: it resolves no selector, defines no flag, and an
argument SHALL be reported as unsupported **without writing anything**.

Both entry points SHALL be governed by the same posture, stated in the leaf's own hard rules because a
second invocable surface is a second thing an automatic path could call:

- writes only on explicit confirmation — not the settings file, not the credential, not either
  `.gitignore`, not the Codex telemetry-consent record;
- SHALL NOT be reached from any automatic path, **explicitly including** the auto-start preamble of
  `ptp-telemetry` §15;
- SHALL run no `ptp-run-at-model` invocation and no auto-start preamble;
- SHALL run no branch guard, no `openspec validate`, and no `ptp-change-selector` resolution;
- SHALL read git only to refuse when `.claude/settings.local.json` is already tracked.

`commands/telemetry.md` SHALL retain a single hard rule naming the delegation and preserving two
invariants — writes only on explicit confirmation, and is never reached automatically — and SHALL NOT
restate the consent-record path, the `env` keys, or the Codex step's mechanics.

The two invariants this change newly duplicates — **writes only on explicit confirmation** and **is
never reached automatically** — end up at three sites: the leaf's hard rules,
`commands/telemetry.md`'s delegation bullet, and `commands/telemetry-setup.md`. Each of those three
SHALL name the other two, so that an editor of one is shown the rest. This obligation is scoped to
those two invariants and those three sites; it does NOT reach pre-existing invariant statements
elsewhere, which this change preserves rather than rewrites — in particular the
only-ptp-step-that-writes-a-Claude-Code-setting bullet in `skills/ptp-telemetry/SKILL.md`, which is
kept verbatim. The leaf MAY note where that broader invariant is also asserted; the existing sites are
not required to be edited to point back.

#### Scenario: Both entry points reach the same skill

- **WHEN** a user runs `/ptp:telemetry setup` and, separately, `/ptp:telemetry-setup`
- **THEN** both invoke the `ptp-telemetry-setup` skill and produce the same prompts, the same rendered
  diff, and the same writes

#### Scenario: The router still dispatches seven subcommands

- **WHEN** `commands/telemetry.md` is read after this change
- **THEN** all seven subcommand names appear in its frontmatter `description`, its `argument-hint`,
  its subcommand table, and its Step-1 enumeration; `setup` is dispatched to `ptp-telemetry-setup`;
  and the other six are dispatched to `ptp-telemetry`

#### Scenario: The dedicated command rejects an argument without writing

- **WHEN** a user runs `/ptp:telemetry-setup` with any argument
- **THEN** the invocation is reported as unsupported, and no settings file, no credential, no
  `.gitignore`, and no consent record is written

#### Scenario: No automatic path reaches the new command

- **WHEN** the auto-start preamble of `ptp-telemetry` §15 runs against a store with no telemetry
  environment configured
- **THEN** it advises running setup, starts nothing, writes no Claude Code setting, and invokes
  neither `/ptp:telemetry setup` nor `/ptp:telemetry-setup`

### Requirement: Relocating setup changes nothing it writes, asks, or refuses

This relocation SHALL be behavior-preserving. After it, `setup` SHALL still write the same **eight**
`env` keys with the same values into `<repo>/.claude/settings.local.json` and no other settings file;
SHALL still redact the credential row in its rendered diff; SHALL still touch only those eight keys
and preserve every other key inside and outside `env`; SHALL still mint the store credential once and
reuse it thereafter; SHALL still perform both `.gitignore` managed-line additions; and SHALL still
apply the confirmed-write ordering — the repository-level `.gitignore`, then
`<telemetry.root>/.gitignore`, then the credential, then `settings.local.json` — so that neither
secret is ever briefly tracked.

Every refusal path SHALL be preserved unchanged: an already-tracked `.claude/settings.local.json`, a
settings file that does not parse as JSON or whose root is not an object, an `env` key that is not an
object, a higher-precedence layer already defining one of the keys, and an unwritable file.

The confirmation prompt semantics SHALL NOT change, and no non-interactive, `--yes`, or `--force` mode
SHALL be introduced.

`scripts/ptp-otel-sink.js` SHALL have **no behavioral change**: its `setup-plan`, `setup-apply`,
`codex-setup-plan`, and `codex-setup-apply` verbs, their arguments, and their emitted results SHALL be
unchanged. Because `/ptp:telemetry setup` remains a valid invocation, every remediation string in that
file that names it SHALL remain accurate and SHALL NOT be rewritten; the outcome is a verification,
not an edit.

#### Scenario: The written block is unchanged

- **WHEN** `setup` is confirmed after this change in a store whose settings file has no telemetry block
- **THEN** the same eight `env` keys are written with the same values, every other key in the file is
  preserved, and the credential value appears in no rendered output

#### Scenario: The write ordering is unchanged

- **WHEN** `setup` is confirmed in a repository whose root `.gitignore` does not yet cover
  `.claude/settings.local.json`
- **THEN** both `.gitignore` reconciliations are written before the credential, and the credential is
  written before `settings.local.json`, so neither secret is ever briefly tracked

#### Scenario: The refusal paths are unchanged

- **WHEN** `setup` runs in a repository where `.claude/settings.local.json` is already tracked by git
- **THEN** it refuses non-fatally, writes nothing, and says the file must be untracked first

#### Scenario: The sink script is verified rather than modified

- **WHEN** `scripts/ptp-otel-sink.js` is hashed after this change and compared with its hash before
  this change began
- **THEN** absent concurrent modification by another change, the hashes are equal — this change
  modified the file in no way — and every `/ptp:telemetry setup` string it emits is still a valid
  invocation. The comparison is against the pre-change working-tree state rather than a branch diff,
  because the branch may carry concurrent work. A mismatch does not by itself establish which change
  caused it: it is recorded as an unresolved concurrent-modification observation and investigated, and
  it counts against this change only if the difference is one this change's own steps could have
  produced

### Requirement: The Codex step stays whole in the substrate and the leaf references it

`setup`'s second, separately-consented Codex step SHALL **remain entirely** in the substrate, and this
change SHALL NOT split, move, stub, or annotate it. Its section is classified `class=substrate` in
full, and its consent-record subsection is a `setup`-facing subsection that stays substrate rather
than a leaf; a leaf slice SHALL NOT relocate a substrate region.

Accordingly `skills/ptp-telemetry-setup/SKILL.md` SHALL contain **no `§13.6`** and no relocated copy
of the Codex step — not the separate-consent rule, not the diff-first rule, not
refuse-rather-than-overwrite, not create-on-confirmation-only, not the gated-on-the-credential-file
rule, not the consent text's contents or its deliberate omissions, not what `setup` may claim, not the
`codex-setup-plan` / `codex-setup-apply` invocations, and not the `blocked` / `refused` relays. It
SHALL instead **cite** the `codex-consent-record` anchor for the step and the
`codex-canonical-rendering` anchor for the `-c otel.*` form, and SHALL name both in its `Substrate
dependencies` list.

This prohibition is scoped to **relocating the step's procedure or its record contract**. It does NOT
reach two things the leaf is separately required to say, and neither counts as a restatement: the
leaf's hard-rule statement that nothing — including the Codex telemetry-consent record — is written
before explicit confirmation, which is the confirm-first posture governing both entry points rather
than the Codex step's own create-on-confirmation-only rule; and the pointer's bare identification of
the step as a second, separately-consented one, which is what makes the citation legible. Both are
permitted, and where the entry-point requirement above mandates the former, that mandate prevails.
What the leaf SHALL NOT do is say anything further about *how* the step behaves.

`skills/ptp-telemetry/SKILL.md`'s Codex telemetry section SHALL be **byte-unchanged** by this change,
including the bare `§13` citation inside its consent-record subsection: that citation continues to
name a live numbered section of the same file, because §13's heading is retained as a substrate stub,
so it resolves without conversion and SHALL NOT be edited.

The seven managed keys SHALL appear in **exactly one prose file** in the repository after this change —
`skills/ptp-telemetry/SKILL.md`, where they already are. This change satisfies that invariant by
performing no move, so no second copy can arise from it. `scripts/ptp-otel-sink.js` carries the same
key names as code constants; that is the implementation of the record, not a second prose source, and
it SHALL NOT be counted against this invariant or changed to satisfy it.

Nothing about the mechanism itself SHALL change: no user-global Codex configuration is written, no
Codex configuration file of its own is written anywhere, `codex.mode` remains the only authority over
whether Codex runs, and the consent record governs only whether telemetry wiring is appended.

#### Scenario: The Codex step is cited, never copied

- **WHEN** `skills/ptp-telemetry-setup/SKILL.md` is read after this change
- **THEN** it contains no `13.6` heading and no restatement of the Codex step's consent flow, gating
  condition, refusal outcomes, or invocations, and instead cites the `codex-consent-record` and
  `codex-canonical-rendering` anchors, both of which its `Substrate dependencies` list names

#### Scenario: The substrate's Codex section carries no diff

- **WHEN** `skills/ptp-telemetry/SKILL.md` is diffed against its pre-change state
- **THEN** no hunk falls within its Codex telemetry section — its procedure, its record contract, its
  seven-key table, and its internal `§13` citation are all exactly as they were

#### Scenario: The consent record's shape has one home

- **WHEN** the repository is searched for the consent record's managed keys
- **THEN** the seven-key table is found in exactly one prose file, `skills/ptp-telemetry/SKILL.md`;
  `skills/ptp-telemetry-setup/SKILL.md` cites it rather than containing a copy; and the only other
  match is `scripts/ptp-otel-sink.js`'s unchanged key constants

#### Scenario: Declining the Codex step is unchanged

- **WHEN** a user confirms the Claude-side step and declines the Codex step
- **THEN** the Claude-side setup is reported as fully completed, no consent record is created, and the
  constructed `codex exec` command line is byte-identical to the pre-change one
