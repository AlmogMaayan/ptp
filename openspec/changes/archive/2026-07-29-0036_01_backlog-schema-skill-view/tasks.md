# Tasks — 0036_01_backlog-schema-skill-view

Sequential. Each task is independently verifiable.

**Global constraint, applying to every task below:** this slice ships **no writer**. No file this
change creates or modifies may instruct any command, skill, workflow, or agent to create, modify, or
delete `openspec/backlog.json`. The `ptp-backlog` skill *describes* the write protocol for future
slices; nothing performs it. `openspec/backlog.json` itself is **not** created by this change.

Two further constraints inherited from `design.md`:

- The validation problem codes are a fixed vocabulary — `unparseable-file`, `unsupported-version`,
  `malformed-file`, `duplicate-id`, `malformed-entry`, `unknown-id`, `self-edge`, `cycle`,
  `depends-and-rejected` — spelled identically in the skill and the spec delta.
- All ordering over backlog ids is **numeric**, never lexicographic, everywhere it appears.

## 1. Verify the premises before writing the contract

- [x] 1.1 Re-read `openspec/changes/0036_01_backlog-schema-skill-view/brainstorm.md` §4.1 (id
      scheme and the `changeEpics` provenance enum), §4.2 (the both-fields invariant only), §4.3
      (ready set, satisfaction rule, ordering, starvation classification), §5 (status vocabulary and
      the schema field list), §7 (the JSON sketch), and §9 assumptions 1–3, 10, 12, 25. Confirm the
      thirteen entry fields and the three `attribution` values transcribed into `design.md` §3 match
      the brainstorm exactly. **Verify:** every field name and enum value in `design.md` §3.2 appears
      in the brainstorm's §5 or §7; no field was invented and none was dropped.
- [x] 1.2 Re-read `skills/ptp-change-selector/SKILL.md` §4 (epic allocation). Confirm that
      `BK-NNNN` allocation as specified needs **no** change to that skill and that nothing in it
      reads the backlog file. **Verify:** `skills/ptp-change-selector/SKILL.md` is left unmodified by
      this change.
- [x] 1.3 Confirm `.gitattributes` already normalizes `openspec/backlog.json` to LF via its
      `* text=auto eol=lf` default line, so no new attribute rule is needed. **Verify (no-op):**
      `.gitattributes` is left unmodified, and the finding is recorded in `design.md` §2.
- [x] 1.4 Confirm this repository's `.gitignore` ignores `/openspec/` wholesale, so the backlog file
      would be **untracked here** — and that the design therefore never asserts the file is committed
      and never relies on git to recover a lost write. **Verify (no-op):** `.gitignore` is left
      unmodified in both directions, and `design.md` §2's *On "committed"* note plus §5's
      no-locking rationale both reflect this.
- [x] 1.5 Read `commands/status.md` and `commands/version.md` and record the exact wording each uses
      for its branch-guard and `openspec validate` exemption, so `commands/backlog.md` states the
      same exemption in the same house style rather than inventing phrasing. **Verify:** the recorded
      phrasing is quoted in the task-6 review of `commands/backlog.md`.

## 2. Author the `ptp-backlog` skill — identity and file contract

- [x] 2.1 Create `skills/ptp-backlog/SKILL.md` with YAML frontmatter (`name: ptp-backlog`,
      `description`) in the house style of `skills/ptp-parallel-fanout/SKILL.md`, whose description
      names what the skill owns and states "Defined here (`0036_01`); this change ships no writer —
      entry creation and detection land in `0036_02`, editing and recovery in `0036_03`, the runner
      in `0036_04`." **Verify:** the frontmatter parses and the file is discovered alongside the
      other `skills/*/SKILL.md`.
- [x] 2.2 Write the *Purpose* section: this skill is the single source of truth for the epic
      backlog's file, in the pattern of `ptp-branch-guard` (branch safety), `ptp-codex-mode` (the
      reviewer gate), `ptp-agent-roles` (role resolution), and `ptp-parallel-fanout` (fan-out
      safety). State that commands reference it rather than restating any part of the contract.
      **Verify:** the section names the four precedent skills and states the no-restating rule.
- [x] 2.3 Write the *The file* section: location `openspec/backlog.json`, project-scoped — intended
      as durable project data, but whether the path is tracked is the **host repository's** decision,
      so the section never asserts the file is committed and ptp touches no ignore rule in either
      direction (`design.md` §2); a plain data file that the OpenSpec CLI neither reads, lists, validates, nor
      archives; sibling precedent `openspec/brainstorms/` and `openspec/analysis/`; and the explicit
      statement that **this change does not create it** — it is created on demand by the first
      writer. **Verify:** the section says the CLI does not read it and that this change creates no
      file.

## 3. Author the schema, serialization, and version gate

- [x] 3.1 Write the *Schema (v1)* section: the two-key top level (`version`, `epics`) and the
      thirteen-field entry table in the canonical key order from `design.md` §3.2, giving each
      field's type, whether it is required on read, and its empty value. Include the `status` enum
      (`pending`, `in-progress`, `done`, `blocked`, `cancelled`), the `changeEpics` element shape
      `{ id, attribution }`, the three `attribution` values with their meanings,
      `dependencyEvidence`'s one-line value rule (no CR, no LF), and the nullable `createdAt` /
      `updatedAt` (`null` or an ISO-8601 UTC instant — never invented). State that the
      schema is defined in full **including fields no command in this change writes**, and why
      (a validator that rejects its sibling slices' output is worse than useless).
      **Verify:** all thirteen field names, all five statuses, and all three attribution values are
      present, and the key order matches `design.md` §3.2 exactly.
- [x] 3.2 Write the *Tolerant read* subsection: only `id`, `title`, `status` are required; every
      other recognized field may be absent and is supplied **in memory only** with its empty value;
      an absent required field is a `malformed-entry` problem and is **never** defaulted (defaulting
      `status` would silently invent ready work); a wrong-typed, out-of-enum, or malformed value is
      reported and **never** coerced. **Verify:** the three required fields are named explicitly and
      the never-default / never-coerce rules are both stated.
- [x] 3.3 Write the *Canonical write* subsection: all recognized fields emitted in canonical order
      including empty ones; `epics` sorted by ascending numeric id; `dependsOn`,
      `dependencyRejected`, `attributionWarnings`, a non-null `runBaseline`, and `changeEpics` sorted
      ascending numerically;
      `dependencyEvidence` keys following `dependsOn` order, with any remaining key (naming a known
      entry that is not a `dependsOn` target) after them in ascending numeric id order so the
      ordering is total; the malformed-identifier rule — numeric ordering applies to well-formed
      values only, and any malformed identifier reaching serialization (legal, since a writer may
      proceed past a `malformed-entry` on a non-`id` field) is preserved as-is and emitted after
      them, ordered ascending by Unicode code point — applying in **every** identifier-bearing
      collection, the id arrays as well as the `dependencyEvidence` keys and the `changeEpics`
      elements' `id`; two-space indent; single trailing
      newline; LF; UTF-8 without BOM; and `updatedAt` bumped **only** on entries the operation
      actually changed. **Verify:** the section states that the same logical state always serializes
      to identical bytes, and the untouched-entry `updatedAt` rule is explicit.
- [x] 3.4 Write the *Unrecognized keys are preserved* subsection: an unknown key at top level or
      inside an entry survives a read-modify-write with its name and complete value intact, is
      emitted after the known keys with multiple unknown keys ordered ascending lexicographically by
      key name (so the output stays byte-stable), is **not** dropped, and is **not** a validation
      problem. State that preservation is of the *data*, not of the file's lexical form — the
      document is reserialized canonically, so original whitespace, indentation, and key placement
      are not retained. State the rationale — whole-file rewriting is exactly where fields go
      missing, and the loss is unrecoverable. **Verify:** the rule covers both top-level and
      entry-level keys, gives a deterministic order for multiple unknown keys, distinguishes data
      preservation from lexical preservation, states that nested keys **inside** an unknown value
      keep their original order and are never re-sorted, and says it is not a problem code.
- [x] 3.5 Write the *Version gate* subsection as a table: `1` → read and write; integer > 1 →
      **refuse both read and write** with `unsupported-version`, naming found and supported versions;
      absent / non-integer / < 1 → `malformed-file`, writes refuse. Include the justification for
      refusing the *write* direction: a tolerant read plus a canonical write would discard every
      field the newer version added, and unknown-key preservation cannot be relied on to survive a
      renamed or restructured field. **Verify:** all three rows are present and the write-refusal
      justification is stated rather than implied.

## 4. Author the IO protocol and id allocation

- [x] 4.1 Write the *IO protocol* section as the numbered read/write sequence from `design.md` §5:
      absent file → the in-memory empty backlog `{ "version": 1, "epics": [] }` with **nothing
      created on disk**; read whole file → parse → version gate → normalize → validate; unparseable →
      **STOP, never overwrite, never truncate, never repair**; writers refuse past any fatal problem
      and past the two id-space structural problems per the writer-eligibility rule in task 5.3;
      modify in memory → serialize the
      complete document → **one** write; on-demand creation folded into that same first write.
      **Verify:** the never-overwrite-an-unparseable-file rule and the no-empty-file-creation rule
      are both stated as absolutes, and the write path is marked as reached by no command in this
      change.
- [x] 4.2 Add the *No locking, no blind writes* subsection: whole-file read-modify-write with no
      lockfile (edits are user-driven and sequential; the future runner is forbidden from fanning
      out); the mitigation for a lost update is the **never-a-blind-write** rule, **not** a lockfile
      and **not** git — per `design.md` §2 whether the file is tracked at all is the host
      repository's decision, so git recovery is never assumed; and every writer re-reads the file
      immediately before modifying it rather than carrying an in-memory document across an
      operation. **Verify:** both rules are present and the no-fan-out justification cites the
      brainstorm's constraint rather than restating fan-out rules.
- [x] 4.3 Write the *Id allocation* section: format `BK-` + zero-padded decimal of **minimum** width
      four, fixed uppercase prefix, case-sensitive; `next = max(numeric part of every id in the file)
      + 1` counting **every** entry regardless of status including `done` and `cancelled`; empty or
      absent backlog → `BK-0001`; a pure function of the file with no persisted counter or manifest,
      mirroring `ptp-change-selector` §4's filesystem-derived allocation. **Verify:** the
      count-every-status rule and the no-persisted-state property are both explicit.
- [x] 4.4 Add to the same section: **all id ordering is numeric, never lexicographic** (so `BK-10000`
      sorts after `BK-0002`), applying to the canonical `epics` sort, the ready-set tie-break, and
      every id array; the explicit non-interaction statement that `BK-NNNN` ids are **not** added to
      the `epic:` / `story:` selector grammar and that `ptp-change-selector` is not modified and does
      not read the backlog; and the stated limitation that hand-deleting the highest-numbered entry
      makes the next allocation reuse its number — accepted deliberately over a persisted counter,
      with v1 shipping no delete operation. **Verify:** the numeric-ordering rule, the
      selector non-interaction statement, and the id-reuse limitation are all three present.
- [x] 4.5 State that **nothing in this change allocates an id** — the rule is defined here and first
      consumed by `0036_02`. **Verify:** the sentence names `0036_02` as the first consumer.

## 5. Author the validator and the ready-set definition

- [x] 5.1 Write the *Validation* section opening: a pure function, document in, ordered problem list
      out; it repairs nothing, coerces nothing, writes nothing, and never mutates what it inspects.
      **Verify:** all four never-clauses are present.
- [x] 5.2 Add the problem-code table with all nine codes, their fatal/structural class, their
      trigger condition, and the detail each reports, transcribed from `design.md` §6.1.
      **Verify:** the nine code spellings match `specs/backlog/spec.md` character for character.
- [x] 5.3 Add the *Fatal vs. structural* subsection: fatal means nothing further is computed (no
      entries rendered, no ready set, no id allocated); structural means entries still render but the
      graph or id space is untrustworthy, so the ready set is withheld. State the rationale — a view
      that shows nothing because one edge dangles is useless exactly when the user most needs it.
      Then add the narrower **writer-eligibility** rule from `design.md` §6.2: a writer refuses past
      any fatal problem **and** past exactly two structural ones — a `malformed-entry` on an entry's
      `id`, and `duplicate-id` — because numeric ordering and `BK-NNNN` allocation are undefined over
      an id that will not parse or that names two entries; it does **not** refuse over `unknown-id`,
      `self-edge`, `cycle`, `depends-and-rejected`, or a `malformed-entry` on a non-`id` field, since
      those describe the graph and refusing there would leave a defective backlog unrepairable
      through ptp. **Verify:** both classes are defined by what they permit, not only by name, and
      the writer-eligibility rule names the two blocking structural codes and the reason the others
      do not block.
- [x] 5.4 Add the *Cycle detection* subsection: evaluated over the whole file's `dependsOn` edge set
      at once; every distinct cycle reported as an ordered id path beginning and ending at the same
      id; edges pointing at unknown ids excluded from the search (already reported as `unknown-id`)
      so one dangling edge cannot mask a real cycle. **Verify:** the exclusion rule and its reason
      are both stated.
- [x] 5.5 Add the *`depends-and-rejected` invariant* subsection: an id may never appear in both
      `dependsOn` and `dependencyRejected` on the same entry, and **this validator is the single
      place that invariant is enforced** — the detector in `0036_02` and the runner in `0036_04`
      reference it rather than restating it. **Verify:** the single-enforcement-point sentence is
      present and names the consuming slices.
- [x] 5.6 Write the *Ready set* section: ready = `status` is `pending` **and** every `dependsOn`
      target's status is `done` **or** `cancelled`; `cancelled` satisfies an edge (a decision, not an
      obstacle — treating it as unsatisfied would strand dependents permanently); `blocked` and
      `in-progress` do **not** satisfy. **Verify:** all five statuses are accounted for as either
      satisfying or not.
- [x] 5.7 Write the *Order* subsection: topological over `dependsOn`, tie-broken by ascending
      **numeric** backlog id, with no priority field; and the determinism statement — ordering reads
      only materialized fields, so for any given saved file the ready set and its order are fully
      deterministic. Add the ownership note: this rule lives **here**, not in the future
      `ptp-backlog-run` skill, because the view needs it in this slice and two owners would be
      enumeration drift; the runner owns only the iteration semantics layered on top and references
      this definition. **Verify:** the ownership note is present and names `0036_04` as the
      referencing consumer.
- [x] 5.8 Write a closing *What this change does not ship* section mirroring
      `skills/ptp-parallel-fanout/SKILL.md`'s no-consumer-wiring statement: no detection, no
      add/edit, no status transition, no recovery or disposition gate, no runner, no `rounds:` token,
      no config key, and no write of `openspec/backlog.json` by anything in this change.
      **Verify:** the section names all three sibling slices (`0036_02`, `0036_03`, `0036_04`) and
      states the no-writer rule explicitly.

## 6. Author the `/ptp:backlog` command

- [x] 6.1 Create `commands/backlog.md` with YAML frontmatter (`description`, and an
      `argument-hint` stating that the command takes no argument), in the thin-command house style of
      `commands/status.md`. **Verify:** the frontmatter parses and the description says read-only.
- [x] 6.2 Write the *Steps* section: invoke / consult the `ptp-backlog` skill for the read,
      validation, and ready-set computation; render the six output sections; STOP with the rendered
      view. Do **not** restate the schema, the IO protocol, the problem codes, or the ready-set rule
      — reference the skill, per the thin-command convention. **Verify:** a reader cannot find the
      field list or the problem-code table duplicated in this file.
- [x] 6.3 Specify the six output sections from `design.md` §9.2: header (path, version, entry count —
      or, when the file is absent, a "no backlog yet" statement naming `/ptp:backlog-add` as the way
      entries are added, **worded so it does not imply that command is already installed**); entries
      table in canonical ascending-numeric-id order with id, title, status, `dependsOn`, the
      unsatisfied subset of `dependsOn` with each blocker's status, `changeEpics` links counted by
      attribution, and a flags cell; ready
      set; attention; validation; recommendation. State that the six-section output is **conditional
      on the absence of a fatal problem**: on a fatal problem the view renders the header, the
      validation section naming it, and the recommendation only, because nothing further is
      computable (`design.md` §6.2) — with the path always shown and any uncomputable header value
      (`version`, entry count) rendered as `unavailable` rather than guessed.
      **Verify:** all six sections are specified, the entries table is
      in canonical order rather than ready order, and the fatal-problem output is specified rather
      than left implicit.
- [x] 6.4 Specify the *attention* section's obligations: surface every entry holding a
      `folder-diff-unconfirmed` `changeEpics` id, surface every entry holding an undispositioned
      `attributionWarnings` prefix, and distinguish all three `attribution` values so a provisional
      or human-vouched link is never shown as authoritative. **Verify:** all three attribution values
      are named and both surfacing obligations are stated.
- [x] 6.5 Specify the *ready-set suppression rule* as a hard rule: a ready set is displayed only when
      the backlog carries no fatal and no structural problem; otherwise it is withheld and the defect
      named in its place, so the view can never show a ready set a runner would refuse to consume.
      Add the two cases on an otherwise valid file that are **not** defects — an empty backlog (a
      no-op) and zero ready entries while `pending` entries remain, reported as
      **blocked-predecessor** starvation with the blocking entries named. State that *structural*
      starvation is deliberately not routed through this path, because every structural cause is
      already a structural validation problem that the suppression rule has already acted on
      (`design.md` §10.5) — so the "not a defect" claim never contradicts the suppression rule.
      **Verify:** the suppression rule is stated as an invariant, the two non-defect cases are
      distinguished from the problem list, and the structural-starvation subsumption is stated with
      its reason.
- [x] 6.6 Specify the *stale `in-progress` flag*: flagged when `status` is `in-progress` **and**
      `runBaseline` is non-null; worded conditionally — "un-reconciled from a crashed run **if no
      backlog run is currently live**" — because a live run sets both fields before its work begins
      and a file read cannot distinguish a running epic from a crashed one. The command never asserts
      a crash and performs no process inspection. **Verify:** the flag's wording is conditional and
      the reason is given, not just the rule.
- [x] 6.7 Write the *Hard rules* section: read-only in the strongest sense — creates **no** file
      **including `openspec/backlog.json` itself**, modifies nothing, deletes nothing, runs no git
      command, runs no `openspec validate`, runs no branch guard (the same exemption `/ptp:status`
      and `/ptp:version` hold, in the phrasing recorded in task 1.5), and is **not** wrapped in
      `ptp-run-at-model`. Takes **no argument and no selector**; an argument is reported as
      unsupported in a single diagnostic line above the header, with the backlog view below it
      identical to the no-argument rendering (no filtering, no reordering) and nothing written. Offers **no**
      reconciliation affordance — it names `/ptp:backlog-edit` in the recommendation only, the way
      `/ptp:status` recommends without running. **Verify:** every one of these rules appears, and the
      never-creates-the-backlog-file clause is explicit rather than implied by "read-only".

## 7. Documentation

- [x] 7.1 Add a `/ptp:backlog` entry to the README command catalog in the established
      bold-command-in-backticks + em-dash + prose format, in a new **Backlog** subsection placed
      after **Status**. Describe it as read-only; state that it shows entries, statuses, the computed
      ready set, stale-`in-progress` flags, provisional change-epic links, and validation problems;
      that it takes no argument; and that it never creates the backlog file. **Verify:** the entry
      renders in the same format as its `/ptp:status` and `/ptp:telemetry` siblings.
- [x] 7.2 Add a Quick-reference card line under a new `Epic backlog (read-only in this release)`
      group: `→ /ptp:backlog  # entries, statuses, ready set, stale flags, validation problems`.
      **Verify:** the line's wording is consistent with the catalog entry from 7.1.
- [x] 7.3 Add a `ptp-backlog` row to the README skills table whose description matches the skill's
      frontmatter description. **Verify:** the row is present and the two descriptions agree.
- [x] 7.4 Add a README version-history entry for this change in the established style citing
      `(0036_01)`, and bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` from
      `0.2.12` to `0.2.13` together. **Verify:** both JSON files carry the same new version and the
      history entry cites `(0036_01)`.
- [x] 7.5 Confirm no manifest command entry is needed — commands are auto-discovered from
      `commands/*.md` and neither manifest enumerates commands (`plugin-docs` spec).
      **Verify (no-op):** neither manifest gains a command list.

## 8. Verification

- [x] 8.1 Run `npx -y openspec validate 0036_01_backlog-schema-skill-view --strict` and fix any
      reported error without changing the agreed direction. **Verify:** the command exits clean.
- [x] 8.2 **Writer-freedom proof.** Grep `commands/`, `skills/`, `workflows/`, and `agents/` for
      `backlog.json`. **Verify:** every hit is either the `ptp-backlog` skill specifying the file
      location and the write protocol *for future slices*, or `commands/backlog.md` reading it —
      no command, workflow, or agent instructs a write, and `commands/backlog.md` contains no
      instruction to create, modify, or delete it.
- [x] 8.3 **No-file proof.** **Verify:** `openspec/backlog.json` does not exist in the working tree
      and is not added by this change.
- [x] 8.4 **Vocabulary-consistency check.** Compare the nine problem codes, the five statuses, the
      three `attribution` values, and the thirteen field names between `skills/ptp-backlog/SKILL.md`
      and `openspec/changes/0036_01_backlog-schema-skill-view/specs/backlog/spec.md`.
      **Verify:** each set matches character for character in both files, with no term appearing in
      one and not the other.
- [x] 8.5 **Untouched-files proof.** **Verify:** `skills/ptp-change-selector/SKILL.md`,
      `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-branch-guard/SKILL.md`,
      `skills/ptp-parallel-fanout/SKILL.md`, `skills/ptp-config/SKILL.md`, `commands/config.md`,
      `commands/status.md`, `.gitattributes`, and `.gitignore` are unmodified by this change.
- [x] 8.6 **Thin-command check.** **Verify:** `commands/backlog.md` does not restate the field list,
      the IO protocol, the problem-code table, the id-allocation rule, or the ready-set definition —
      each lives only in `skills/ptp-backlog/SKILL.md`.
- [x] 8.7 **Success-criteria walk.** Re-read `proposal.md > Success criteria` and confirm each
      bullet is demonstrably satisfied, citing the task above that establishes it.
