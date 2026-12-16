# Tasks — 0036_02_backlog-add-and-detection

Sequential. Each task is independently verifiable. This slice **consumes** the schema, file IO,
validation, and id allocation that `0036_01_backlog-schema-skill-view` establishes on
`skills/ptp-backlog/SKILL.md` — it must not restate or redefine any of them.

This repository's artifacts are prose (commands, skills, specs, README), so each step's "test" is a
concrete **Verify** check against the written file rather than a unit test.

## 1. Preconditions

- [x] 1.1 Confirm `skills/ptp-backlog/SKILL.md` exists and read its sections on the file location,
      the schema (including the `dependsOn` / `dependencyEvidence` / `dependencyRejected` /
      `status` fields), the whole-file read-modify-write IO protocol, the on-demand file creation
      rule, the validation rules **including the writer-eligibility rule** (which problems a writer
      refuses over and which it must not refuse over), and the backlog id allocation.
      **Verify:** every section this slice will cite resolves to a real heading. If the file does
      not exist, **STOP** — this slice cannot land before `0036_01`. Do **not** create a stub skill.
- [x] 1.2 Confirm the `backlog` capability spec exists at `openspec/specs/backlog/spec.md` (or is
      present as `0036_01`'s unarchived delta) and note its requirement titles.
      **Verify:** none of this slice's ten requirement titles collides with an existing one. If a
      collision exists, rename this slice's requirement rather than modifying `0036_01`'s.
- [x] 1.3 Read `commands/analyze.md` and `commands/brainstorm.md` for the thin-command shape, and
      the "Optional caller-side `model:` override token" section of `skills/ptp-run-at-model/SKILL.md`.
      **Verify:** the frontmatter keys, the `ptp-branch-guard` preamble wording, and the `model:`
      token reference wording that `commands/backlog-add.md` will mirror are identified.

## 2. The dependency-detection contract on `ptp-backlog`

- [x] 2.1 Add a top-level `## Dependency detection` section to `skills/ptp-backlog/SKILL.md`, opening
      with a one-paragraph statement that this skill owns the detection contract and that every
      **detection-invoking** backlog writer — `/ptp:backlog-add` now, `/ptp:backlog-edit` in `0036_03`
      — invokes it unchanged. State that it does not extend to writers that do not infer dependencies:
      `/ptp:backlog-run` (`0036_04`) writes execution state and runs no detection.
      **Verify:** the section is on the skill, not in any command file, and no command restates it.
- [x] 2.2 Write **Phase 1 — the bounded input set**: every backlog entry's `title` and `description`;
      the capability-name list from `npx -y openspec list --specs`; the active change-folder ids under
      `openspec/changes/`. State that the backlog's own `title`/`description` prose is read in full
      (it carries the detection signal) and that sources 2 and 3 are **names only** — do not let the
      phrase be read as forbidding use of descriptions. Give the never-list explicitly: never a full
      capability spec body, never a change artifact body (`proposal.md` / `design.md` / `tasks.md` /
      spec deltas), never a source file. State that the bound is fixed — not to be widened for more
      signal, not to be narrowed by dropping the `--specs` list, and record why the `--specs` list is
      kept (one call, a small number of short strings, capability overlap is the highest-signal edge).
      **Verify:** all three sources and the never-list are present verbatim; the section does not
      re-open the scope as a choice.
- [x] 2.3 Write **Phase 2 — both-directions candidate proposal**: for the subject entry `E` and every
      other entry `T`, the forward candidate `E depends on T` and the reverse candidate
      `T depends on E`. State that this is **mandatory on every add and edit on which detection runs**,
      never conditional — with the single exception of the suppression case (a writer-eligible
      structural defect in the loaded file means detection does not run at all), and no other
      ground for skipping or narrowing it.
      Add the precision paragraph: mandating both directions fixes the candidate *scope*, not the
      *outcome*; detection is LLM judgment and is **not** reproducible; the determinism the design
      guarantees is downstream — given a saved file, ready set and ordering are pure functions of it.
      Also state the **decision criterion** the candidates are judged against, so the contract is not
      satisfiable by proposing nothing: `A` depends on `B` when the work `B` describes must land before
      the work `A` describes can proceed — `A` builds on, extends, or modifies an artifact, capability,
      schema, skill, or command that `B` introduces. Propose the edge when the bounded inputs plainly
      establish that ordering; do not propose one for mere topical overlap with no ordering constraint;
      judgment is reserved for genuinely ambiguous relationships, not for the plain cases.
      **Verify:** the word "mandatory" (or an equally binding SHALL/MUST) appears, the
      non-reproducibility caveat is stated rather than implied, and the decision criterion is present
      so that "evaluate everything, propose nothing" is not a conformant reading.
- [x] 2.4 Write **Phase 3 — the write-target filter**. Define the **write-target** of a candidate
      `A depends on B` as `A`, the entry whose `dependsOn` would gain `B`. Then give the refusal
      table: `B` not an existing entry id → `unknown-id`; `A` and `B` the same entry → `self-edge`;
      `B ∈ A.dependencyRejected` → `rejected-by-target`; `A.status ∈ {done, in-progress}` →
      `target-status`; and `B ∈ A.dependsOn` already → an ordinary **no-op, not a refusal**.
      Add a note that these are **detection-refusal grounds, not validation problem codes** — three
      names (`unknown-id`, `self-edge`, `cycle`) are shared with `0036_01`'s validation vocabulary, but
      a validation problem is a defect already in the file, which under `0036_01`'s writer-eligibility
      rule either STOPs the add outright (fatal and id-space defects) or suppresses detection while the
      add proceeds (the five writer-eligible structural defects), whereas a refusal ground is a
      candidate declined against a file whose graph was sound enough for detection to run at all.
      Mark `unknown-id` and `self-edge` as **backstops, not routine outcomes**: unreachable from
      detection-proposed candidates (Phase 2 draws endpoints from the existing entry set and never
      pairs the subject with itself, and such a file is a writer-eligible structural defect that suppresses
      detection entirely while the add still proceeds), retained
      because `/ptp:backlog-edit` reuses this contract with user-supplied candidate edges, and
      indicating an upstream contract violation if they ever fire during detection.
      State that the rows are **ordered** and that the already-present check runs **first**, settling
      the candidate outright ahead of every refusal check — so an already-present edge on a `done` or
      `in-progress` target is a silent no-op, not a `target-status` refusal, because no write is being
      attempted. (Reachable when `/ptp:backlog-edit` re-runs detection over entries that already carry
      edges; without the precedence, two rows match the same candidate.)
      **Verify:** all five rows present, each check is stated as evaluated against `A`, the
      two-vocabularies note is present, and the already-present precedence is explicit.
- [x] 2.5 In the same phase, add the two paragraphs that make the subtle rules explicit:
      (a) `dependencyRejected` is consulted on the **entry being written to**, whichever entry the
      invocation nominally targets — so a rejection recorded while editing `Y` survives a later,
      unrelated add/edit of `X` proposing the same `Y → X` edge from the other end;
      (b) automatic writes go **only** to `pending` / `blocked` / `cancelled` targets, because an edge
      onto a `done` entry asserts an ordering already violated and is unenforceable (only `pending`
      entries enter the ready set), and an entry that is `in-progress` is executing and mid-write by
      the runner — both refusals are **reported with the target's status**, and the user may still
      record such an edge deliberately through `/ptp:backlog-edit`. State why `cancelled` stays on the
      permissive side despite also being terminal: a cancelled entry can be revived to `pending`
      (`0036_03`), so an edge onto it becomes live, whereas a `done` entry has no revival.
      **Verify:** both paragraphs name the concrete failure they prevent, not just the rule, and the
      `cancelled`-versus-`done` asymmetry is justified rather than merely asserted.
- [x] 2.6 Write **Phase 4 — the atomic cycle check**: build the graph of existing `dependsOn` edges
      **plus every surviving candidate** and test it **once**; acyclic → accept all; cyclic → discard
      **every** candidate together and name the cycle. State the worked reason: `X → Y` and `Y → X`
      are each individually acyclic but form a cycle together, so per-edge validation would make the
      file a function of evaluation order. State that the all-or-nothing unit is the **candidate edge
      set**, not the invocation — entry creation (add) and the user's explicit field edit (edit) are a
      separate write that still proceeds.
      State that this phase presumes the loaded graph is sound: when the file already carries a
      writer-eligible structural defect, detection was suppressed before this point, so the candidate
      set is empty and no pre-existing-versus-introduced cycle distinction is ever needed.
      **Verify:** the section forbids per-edge validation explicitly, carries the `X → Y` / `Y → X`
      example, and states the already-defective-graph suppression.
- [x] 2.7 Write **Phase 5 — apply and persist**: for each accepted candidate `A → B`, append `B` to
      `A.dependsOn`, set `A.dependencyEvidence[B]` to a one-line rationale citing which bounded input
      grounded it, and bump `A.updatedAt`; then persist through the skill's existing whole-file
      read-modify-write in **one** write. Include a short worked `dependencyEvidence` example showing
      a capability-name-grounded rationale and a description-grounded one.
      **Verify:** the single-write rule is stated, and the example rationales cite their input source.
- [x] 2.8 Add the **additive-only** subsection as explicit MAY / MUST NOT lists. MAY: add an edge
      absent from both `dependsOn` and `dependencyRejected` of the write-target; write evidence for an
      edge it just added; bump `updatedAt` on entries it modified. MUST NOT: remove any id from any
      `dependsOn`; rewrite an edge added earlier or overwrite an existing `dependencyEvidence` entry;
      write evidence for an edge it did not add in this operation; overwrite the evidence of an edge
      already present in `dependsOn` — stating the one narrow exception, that a **residual** entry
      (key naming an edge absent from `dependsOn`, as a hand edit can leave behind) is replaced by the
      current rationale when detection adds that very edge, and is otherwise left exactly as found;
      write to `dependencyRejected`;
      modify `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `id`, or `createdAt`;
      modify `title` / `description` / `notes` on **any** entry including the subject (detection writes
      only edges, evidence, and `updatedAt` — composing those fields is the invoking command's own
      primary write, not detection's).
      Close with the accepted consequence — an edge detected on flawed reasoning persists until a
      human removes it — and the asymmetry that justifies it.
      **Verify:** removal is stated as **only** a user act via `/ptp:backlog-edit`, and every MUST NOT
      clause enumerated above appears in the written list, none dropped.
- [x] 2.9 Add the **evidence-as-provenance** subsection: detection writes evidence for exactly the
      edges it adds and for no others, so an edge it added carries an entry and one it did not add does
      not. State this as a **convention detection maintains over its own writes, not a file
      invariant** — the backlog is hand-editable and `0036_01`'s validator only requires an evidence
      key to name an existing entry, not to correspond to an edge in `dependsOn`, so a hand-edited file
      may carry evidence for a user-entered edge or a residual entry for a removed one; detection
      neither repairs such an entry (the additive-only prohibitions forbid it) nor relies on the marker
      for anything beyond audit. Ordering ignores the distinction because `dependsOn` is the single
      authoritative edge set. Note that the evidence **lifecycle on removal and re-add** is
      `/ptp:backlog-edit`'s obligation in `0036_03` and is deliberately not defined here.
      **Verify:** the forward reference to `0036_03` is present so the omission reads as scoped, not
      as a gap.
- [x] 2.10 Add the **report obligation** subsection: name the created/edited entry; name **every**
      entry modified individually, including reverse-edge targets the user did not mention, with the
      edges and evidence written to each; enumerate **every** refused candidate with its ground
      (`unknown-id` / `self-edge` / `rejected-by-target` / `target-status` naming the status / `cycle`
      naming the cycle); and state explicitly when no other entries existed to compare against.
      **Verify:** the subsection states that a silent reverse-edge write and a dropped refusal are
      both contract violations.

## 3. `commands/backlog-add.md`

- [x] 3.1 Create `commands/backlog-add.md` with frontmatter carrying a `description` (free-text epic
      request in, one backlog entry out, dependency detection run in both directions, autonomous) and
      an `argument-hint` of `"<free-text description of the epic to add> [model:<model>.<effort>]"`.
      **Verify:** the frontmatter keys and style match `commands/analyze.md`.
- [x] 3.2 Add the `## Inputs` block (`Request: $ARGUMENTS`, noting the optional anywhere-in-text
      `model:` token) and the `## Branch safety (first step)` block, citing the `ptp-branch-guard`
      skill by reference and stating that the branch name derives from a ≤5-kebab-word summary of the
      request because no change id exists for a backlog add. Add the ordering note that the read-only
      `model:` parse runs **before** the guard.
      **Verify:** the guard rule is referenced, not restated, matching `commands/analyze.md`.
- [x] 3.3 Add the `## Steps` block in this order: (1) parse and strip the `model:` token per
      `ptp-run-at-model` — absent → `opus.high`, one valid candidate → that target, invalid or
      duplicated → **STOP in the outer session** before the guard and before any main run; (1a) require
      the request remaining after the token is stripped to be non-empty, STOPping in the outer session
      the same way when it is not (`/ptp:backlog-add model:opus.high` leaves nothing to compose from,
      and the schema requires a non-empty `title`) — never invent an epic to fill it; (2) run the
      branch guard; (3) run the remaining work as one `ptp-run-at-model` main run at the resolved
      target, invoking the `ptp-backlog` skill inline; (4) STOP and report.
      **Verify:** the token parse precedes the guard in document order, and the note that this command
      spawns nothing of its own (so it wraps with no second nesting level) is present.
- [x] 3.4 Inside the main-run step, list the skill-delegated sequence without restating methodology:
      read + validate the backlog file **through the skill**, following the skill's on-demand creation
      rule and its writer-eligibility rule by reference — the command names the outcomes (STOP and
      report, or proceed with detection suppressed and report) without enumerating the problem codes
      or restating which class falls where; those live in the skill, spec, and design → allocate the id
      → compose
      the entry → run dependency detection → persist one whole-file write, which is what creates the
      file on demand when it was absent → report.
      **Verify:** validation is stated as preceding id allocation and every mutation, and no step
      before the single write creates the file.
- [x] 3.5 State in the command only the **add-specific composition policy**, referencing the
      `ptp-backlog` skill for the field set itself: the new entry is `status: "pending"` with every
      recognized field other than that `status`, the allocated `id`, the derived `title`, and the
      request `description` at its empty value **per the skill's schema**, *except* `createdAt` and
      `updatedAt`, which the add-composition policy sets to the same current UTC ISO-8601 instant
      rather than to the schema's empty value of `null` (do not enumerate the thirteen fields in the
      command — `0036_01` requires commands to reference the skill rather than restate the schema, and
      this slice's own spec forbids the restatement); `title` is a short derived label of **one to
      eight words, never empty** (state the policy only — per 3.4 the command names no problem code
      and does not restate the writer-eligibility rule; the reason it must never be empty is that
      `0036_01` classifies a present-but-empty `title` as a `malformed-entry` its writer-eligibility
      rule would not refuse, so a badly-composed entry would go uncaught — that rationale is for the
      author of this task, not text for the command); and `description` carries the request text **substantively verbatim**,
      with the reason — it is what `/ptp:full` later receives as its free-text request.
      **Verify:** the "do not paraphrase the request" instruction is explicit, and the command names no
      field list beyond `status`, `title`, and `description`.
- [x] 3.6 Add the `## Hard rules` block: autonomous — no clarifying questions, no AskUserQuestion, no
      approval pause; do **not** restate the schema, IO protocol, id allocation, validation, or
      detection rules (the `ptp-backlog` skill owns them); **beyond initializing the new entry under
      the add-composition policy**, do **not** write to `dependencyRejected`, `status`, `changeEpics`,
      `attributionWarnings`, or `runBaseline` — on the new entry those fields are set once at
      composition and on every pre-existing entry they are never touched; do **not** remove any
      existing edge; do **not** chain `/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step;
      do **not** commit or archive.
      **Verify:** every rule is present and none duplicates detection methodology.

## 4. README

- [x] 4.1 Add a `/ptp:backlog-add` entry to the README command catalog, adjacent to the `/ptp:backlog`
      entry `0036_01` added, in the established bold-command + em-dash format: what it takes
      (free-text epic request), what it produces (one backlog entry with an allocated id), that
      detection runs in both directions and reports every entry it modified and every edge it refused,
      and that it is autonomous.
      **Verify:** the format matches the surrounding catalog entries exactly (bold command with its
      argument shape, em dash, sentence case prose).
- [x] 4.2 Add the matching Quick-reference card line for `/ptp:backlog-add`, in the card's existing
      arrow-and-comment column format.
      **Verify:** column alignment and comment style match the neighbouring lines.
- [x] 4.3 Confirm `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gained no command
      list entry (auto-discovery, per the `plugin-docs` capability).
      **Verify:** `git diff` shows no manifest command-list change. If a sibling slice of this epic has
      not already bumped the plugin patch version, bump it once here; if one has, do not bump again.

## 5. Verification

- [x] 5.1 Re-read `skills/ptp-backlog/SKILL.md` end to end and confirm the detection section states
      all ten normative points: the names-only input bound; mandatory both-direction analysis; the
      dependency **decision criterion** (so "evaluate everything, propose nothing" is not conformant);
      the four refusal grounds plus the already-present no-op **and its first-in-order precedence**;
      the write-target keying of
      `dependencyRejected`; the `done` / `in-progress` write refusal with its report obligation; the
      atomic whole-candidate-set cycle check with per-edge validation forbidden; the additive-only
      MAY / MUST NOT lists; and the evidence-write rule.
      **Verify:** each point is locatable by heading or by an explicit SHALL/MUST sentence.
- [x] 5.2 Confirm `commands/backlog-add.md` restates none of the above — it references the skill.
      **Verify:** the command contains no refusal table, no input-set list, and no cycle-check rule.
- [x] 5.3 Walk the `## Success criteria` list in `proposal.md` item by item against the written files
      and confirm each is satisfiable, including: an empty/absent backlog producing one edge-free
      entry with an explicit "no other entries" report; a plainly-prerequisite existing entry
      producing a forward edge **with** an evidence line; a plainly-dependent existing `pending` entry
      receiving a reverse edge that the report names; `done` / `in-progress` targets refused and
      reported with their status; a `rejected-by-target` refusal reported; and a cycle discarding all
      candidates while the new entry still exists with an empty `dependsOn`.
      **Verify:** every criterion maps to a specific sentence in a written file.
- [x] 5.4 Confirm no file outside this slice's surface changed — in particular
      `skills/ptp-change-selector/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`,
      `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, and
      `skills/ptp-parallel-fanout/SKILL.md` are untouched.
      **Verify:** `git status` lists only `commands/backlog-add.md`, `skills/ptp-backlog/SKILL.md`,
      `README.md`, this change folder, and (at most, and only if no sibling slice did) the two
      manifests.
- [x] 5.5 Run `npx -y openspec validate 0036_02_backlog-add-and-detection --strict` and fix any
      reported errors without changing the agreed direction.
      **Verify:** the command exits clean.
