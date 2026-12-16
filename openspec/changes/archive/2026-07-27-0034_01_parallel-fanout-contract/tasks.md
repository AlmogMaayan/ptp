# Tasks — 0034_01_parallel-fanout-contract

Sequential. Each task is independently verifiable. This slice ships a contract only — **no command
may gain a `parallel.*` reader or a `parallel:` parser in this change.**

## 1. Verify the concurrency premises before writing the contract

- [x] 1.1 Re-read `openspec/specs/telemetry/spec.md` — *Requirement: The run ledger is append-only
      and records one run window per main run* and *Scenario: Concurrent writers do not corrupt the
      ledger* — plus the `runs.csv` dual-write initialization rule. Confirm the existing
      single-append-per-line protocol is sufficient for concurrent fan-out members, and confirm that
      enumerate **every** shared path a member writes when `telemetry.mode` is `on` — the NDJSON
      ledger and its CSV dual-write at minimum — so condition 1's exception covers all of them and
      needs no entry outside the telemetry store.
      **Verify:** the finding is recorded verbatim in `design.md` § 8; no telemetry file is edited.
      **If a gap is found:** STOP and raise it as a separate change — do not patch telemetry here.
- [x] 1.2 Re-read `skills/ptp-branch-guard/SKILL.md` and confirm the existing "workflow agents must
      reach only the no-op path" rule already covers safety condition 2, so the new skill restates
      rather than extends it. **Verify:** `skills/ptp-branch-guard/SKILL.md` is left unmodified.
- [x] 1.3 Re-read `skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `fast:` switch* and
      record the exact section title to cite. **Verify:** the citation in the new skill resolves to
      a real heading in that file.

## 2. Author the `ptp-parallel-fanout` skill

- [x] 2.1 Create `skills/ptp-parallel-fanout/SKILL.md` with YAML frontmatter (`name`,
      `description`) in the house style of `skills/ptp-agent-roles/SKILL.md`, including the
      "defined here (0034_01); consumed by 0034_02/0034_03; this change performs no consumer wiring"
      sentence in the description. **Verify:** frontmatter parses and the file is discovered
      alongside the other `skills/*/SKILL.md`.
- [x] 2.2 Write the *Purpose* section: fan-out is a caller-side orchestration concern; each member
      **is** one `ptp-run-at-model` main run, so only the sequencing of invocations changes. State
      the invariant as **one main run per invocation** and spell out both directions — `main=claude`
      starts one foreground Agent-tool subagent at the target model with the effort directive
      injected (one Agent nesting level consumed); `main=codex` starts one write-capable `codex exec`
      run and **never** an Agent-tool subagent — and state that in either direction the member runs
      the work inline and starts no further main run. **Verify:** the section names both directions,
      never claims a foreground subagent universally, states the effort injection and the
      run-inline / no-second-spawn mechanics, and gives the one-level-nesting argument for the
      `claude` direction.
- [x] 2.3 Write the *Four safety conditions* section — write-disjointness by construction (naming
      pre-allocated `openspec/changes/<id>/` folders as qualifying and shared source as not), no git
      state change in any member, order-independent aggregation sorted by ascending change id, and
      join-then-gate with its explicit safety-kept / economy-lost trade. State them as caller
      obligations with no runtime enforcement, and state that a caller unable to establish all four
      runs serially. Scope condition 1 to the member's **work product** and state the closed,
      exception for the shared `ptp-telemetry` store's already-concurrency-safe protocols — both the
      append-only ledger and its atomic-rename-initialized CSV dual-write, admitting nothing by
      analogy — so a telemetry-enabled fan-out does not fail condition 1 on its own telemetry
      writes. **Verify:** all four are present and numbered; the serial fallback is stated; the
      telemetry exception is present, closed, and cites **both** the append-only ledger protocol and
      the CSV dual-write's atomic-rename initialization.
- [x] 2.4 Write the *Config resolution* section for `parallel.mode` (enum `on|off`, default `off`)
      and `parallel.maxConcurrency` (integer 1–10, default `3`), mirroring
      `skills/ptp-agent-roles/SKILL.md`'s layered forgiving reader (global then project, project
      overriding key-by-key; missing/absent/unparseable/out-of-range leaves the prior value; never
      throw, never STOP). **Verify:** the pseudocode block covers all four failure modes.
- [x] 2.5 Write the *Effective decision* section: token (if valid) overrides resolved mode; absent
      token means config applies; conditions are checked **after** the decision and can only
      downgrade it to serial. **Verify:** the ordering "conditions gate, token never overrides
      safety" is explicit.
- [x] 2.6 Write the *Concurrency cap* section: at most `maxConcurrency` members simultaneously; more
      members run as successive **batches**, each joined before the next; aggregation sorts once at
      the end across all batches. **Verify:** the 7-members-cap-3 worked example is present.
- [x] 2.7 Write the *`parallel:on|off` token* section **by reference** to
      `skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `fast:` switch*, restating only the
      three deltas (overrides `parallel.mode`; absent ≠ `off`; independent of `fast:`/`model:`), and
      stating that **no command parses it in this change**. **Verify:** the section does not
      duplicate the grammar/detection/refusal mechanics prose.
- [x] 2.8 Write the *Reserved dependency-wave variant* section: named as the fallback shape if
      per-item independence ever fails, explicitly not specified or implemented here.
      **Verify:** the section says "not specified in this change".
- [x] 2.9 Write the *This change defines the contract only* section, mirroring
      `skills/ptp-agent-roles/SKILL.md`'s default-preservation invariant, and a closing *Summary of
      the contract* bullet list. **Verify:** the no-consumer-wiring statement names `0034_02` as the
      first consumer; and the finished skill is a pure prose contract — it instructs no spawn, no git
      command, no CLI probe, and no file write anywhere in the file.

## 3. Extend the `ptp-config` parameter registry

- [x] 3.1 Add the two registry entries to `skills/ptp-config/SKILL.md` § *Parameter registry*:
      `parallel.mode` (kind `enum`, path `["parallel","mode"]`, values `off`/`on`, default `off`,
      label "Run planning stages in parallel") and `parallel.maxConcurrency` (kind `integer`, path
      `["parallel","maxConcurrency"]`, range 1–10, default `3`, label "Max parallel fan-out
      members"). **Verify:** both appear in the registry array.
- [x] 3.2 Update every other enumeration in `skills/ptp-config/SKILL.md` that
      `openspec/specs/config/spec.md` names: the parameter-count sentence, the step-2 selection
      menu, the step-3 parent-shape validation rules, the step-4 per-kind value-selection
      subsections, the step-5 safe-merge-write parent-creation clause, the error-handling table, and
      the hard rules (including a "never write an out-of-enum `parallel.mode`" and a "never write a
      `parallel.maxConcurrency` outside 1–10" rule). **Verify:** a grep for `parallel.` in that file
      hits every one of the eight surfaces.
- [x] 3.3 Update `commands/config.md` wherever it enumerates parameters. **Verify:** the command's
      list matches the skill registry exactly.
- [x] 3.4 Reconcile the count: the registry now holds **eleven** parameters. Fix every
      **current-state** count sentence — `skills/ptp-config/SKILL.md`, `commands/config.md`, and the
      README `## Configuration` section (this also repairs the pre-existing seven-vs-nine drift in
      `openspec/specs/config/spec.md`, already handled by this change's spec delta).
      **Verify:** no current-state enumeration states a count other than eleven. The README
      `## Version history` table is **out of scope** — its entries record the count as of a past
      release ("registry now seven/eight/nine parameters") and SHALL NOT be rewritten.

## 4. Amend the `run-at-model` prose

- [x] 4.1 Update the multi-item sentence at `skills/ptp-run-at-model/SKILL.md` (currently "invokes
      `ptp-run-at-model` once **per item in sequence**, one blocking run at a time") to state the
      sequential default plus the conditional concurrency allowance, and to point at
      `skills/ptp-parallel-fanout/SKILL.md` for the conditions. **Verify:** the sentence no longer
      reads as an unconditional prohibition, and the one-foreground-run-per-invocation rule nearby
      is untouched.
- [x] 4.2 Add the explicit exclusion sentence: the relaxation never applies to `/ptp:apply`,
      `workflows/ptp-full-apply.js`, or `/ptp:archive` (`skills/ptp-archive-and-deploy/SKILL.md`
      Phase A) — the first two write shared source files, the third merges deltas into the shared
      `openspec/specs/` tree, so none can establish condition 1. **Verify:** the exclusion names all
      three by path/command, matching the two exclusion scenarios in the `run-at-model` spec delta.
- [x] 4.3 The bullet being edited in 4.1 uses `/ptp:archive epic:XXXX` as its worked example of a
      multi-item selector. Keep an example that stays sequential from being read as licensing
      concurrency: state in the same bullet that `/ptp:archive` (like `/ptp:apply`) cannot establish
      condition 1 — it merges each delta into the shared `openspec/specs/` tree — so it remains
      sequential. **Verify:** the bullet's example is not left implying archive may fan out.
- [x] 4.4 Update `skills/ptp-archive-and-deploy/SKILL.md` (Phase A, the "**never a parallel
      fan-out**" sentence), which today justifies its sequencing by citing a `ptp-run-at-model`
      "hard rule: … once per item in sequence" that this change amends. Keep the never-parallel
      rule and re-ground it in `ptp-parallel-fanout` safety condition 1 (archiving writes the shared
      `openspec/specs/` tree). **Verify:** the file no longer quotes the amended sentence as an
      unconditional hard rule, and its never-parallel conclusion is unchanged.
- [x] 4.5 Confirm no other part of `skills/ptp-run-at-model/SKILL.md` changed — in particular the
      `model:` and `fast:` sections and the telemetry bracket. **Verify:** a diff of that file shows
      only the edits in 4.1–4.3.

## 5. Documentation

- [x] 5.1 Add a `### parallel.mode and parallel.maxConcurrency` subsection to README
      `## Configuration`, in the shape of the existing `roles.main` and `telemetry.mode`
      subsections: the parameter table (key, type, default, purpose), an example config block, the
      precedence list, and a sentence stating that with `parallel.mode` off — the default — every
      flow is byte-identical to before. **Verify:** the subsection renders beside the existing ones
      and states the default-off invariant.
- [x] 5.2 Add a `ptp-parallel-fanout` row to the README skills table. **Verify:** the row is present
      and its description matches the skill's frontmatter description.
- [x] 5.3 Add a README version-history entry for this change in the established style, bumping
      `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to the next patch version
      together. **Verify:** both JSON files carry the same new version and the history entry cites
      `(0034_01)`.

## 6. Verification

- [x] 6.1 Run `npx -y openspec validate 0034_01_parallel-fanout-contract --strict` and fix any
      reported error without changing the agreed direction. **Verify:** the command exits clean.
- [x] 6.2 **Inertness proof.** Grep the repository for `parallel.mode`, `parallel.maxConcurrency`,
      and `parallel:` across `commands/`, `skills/`, `workflows/`, and `agents/`. **Verify:** the
      only hits that govern behavior are inside `skills/ptp-parallel-fanout/SKILL.md`,
      `skills/ptp-config/SKILL.md` (registry/prompting), `commands/config.md`, README, and the
      `run-at-model` cross-reference — no command reads the config or parses the token.
- [x] 6.3 **Untouched-files proof.** Verify `commands/plan-multiple.md`, `commands/full-plan.md`,
      `skills/ptp-full/SKILL.md`, `commands/apply.md`, `workflows/ptp-full-apply.js`,
      `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-review-loop/SKILL.md`,
      `skills/ptp-codex-mode/SKILL.md`, and `skills/ptp-telemetry/SKILL.md` are unmodified by this
      change.
- [x] 6.4 **Enumeration-consistency check.** Compare all eight `ptp-config` enumeration surfaces
      plus `commands/config.md` and README. **Verify:** each lists the same eleven parameters.
- [x] 6.5 **Success-criteria walk.** Re-read `proposal.md > Success criteria` and confirm each bullet
      is demonstrably satisfied, citing the task above that establishes it.
