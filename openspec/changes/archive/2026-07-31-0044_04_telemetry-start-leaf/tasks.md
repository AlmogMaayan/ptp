# Tasks — 0044_04_telemetry-start-leaf

**Goal:** extract the `start` lifecycle action from `skills/ptp-telemetry/SKILL.md` into
`skills/ptp-telemetry-start/SKILL.md` + `commands/telemetry-start.md`, leaving every shared lifecycle
contract in substrate and rewiring the router's `start` arm.

**Architecture:** verb/noun split. The leaf owns what `start` *does*; the substrate keeps the
identity contract, the lockfile field contract, the three named lockfile states, the self-heal, the
preamble, and the hard lifecycle rules. See `design.md` §1–§4.

**Tech stack:** Markdown prompt contracts only. No executable changes, no test harness — verification
is textual (`rg`) plus `openspec validate --strict`.

## Global constraints

- **No executable change.** `scripts/ptp-otel-sink.js` is not edited, renamed, or re-specified.
- **No duplication.** Every rule lands in exactly one file. Where the leaf needs a substrate rule it
  **cites the `0044_01` anchor** in the LR-3 cross-file form `` `ptp-telemetry` [anchor-id] `` — the
  section number may follow as a parenthetical gloss, never as the citation itself — and never copies
  the text (LR-1).
- **`0044_01`'s classification is the cut line, and this slice does not change it.** §14 is
  substrate; inside it only `### 14.1` (`[start-methodology]`, `owner=start`) is this slice's leaf.
  Where a step below removes text from substrate-classified §14.2, §14.3, or §14.8 it removes a
  **start verb** only — every definition stays and every class stays (`design.md` §2). Add, delete,
  or rename **no** anchor id and **no** registry row; the whole slice contains exactly **one** sentinel
  edit, §14.1's class flip in Step 4.3.
- **Numbering is frozen.** `0044_01` freezes section numbers for the life of the plugin and forbids
  reusing a vacated number. Renumber nothing, and retain `### 14.1`'s heading and number as a stub.
- **No dependency inversion.** `skills/ptp-telemetry/SKILL.md` may *mention* the leaf as the performer
  of the start action; it may never depend on it for a definition (`design.md` §1, `0044_01` LR-5).
- **Do not touch §14.5 (`stop`) or §14.6 (`status`)** — owned by slices 0044_05 and 0044_02.
- **Do not touch §9.1, §9.2, §9.3, or §15** — substrate, owned by 0044_01, with **exactly one**
  exception: §15.1 **step 5**'s dangling *"the §14 idempotent start"* phrase, reworded and nothing else
  (Step 4.7) — plus, optionally, naming `migration-conflict` in step 2, which needs no edit to resolve. §9.1's *"`start` resolves
  the script from the installed plugin directory … cannot be located → non-fatal error, start nothing"*
  names `start` but stays: §15's preamble resolves the same script (`design.md` §2.1).
- **Do not commit.** This repo's standing instruction is that commits happen only on explicit request.

---

## Task 1 — Record the pre-change baseline for the §14 region

**Files:** none modified. Read `skills/ptp-telemetry/SKILL.md`.

- [x] **Step 1.1** — Read §14 in full (the section titled *The sink lifecycle*, ~lines 1312–1488) and
      §15.1 steps 2 and 5, so the removals in Task 4 are made against text you have actually read.
- [x] **Step 1.2** — Run the exclusivity baseline and save the output for comparison in Task 6:

```bash
rg -n "already-listening|start-failed|port-migration|started_by=auto|bind failure" skills/ commands/
```

      Expected today: every hit is inside `skills/ptp-telemetry/SKILL.md` plus the `start` mentions in
      `commands/telemetry.md`. Note the exact hit set — Task 6 asserts the post-change set against it.
- [x] **Step 1.3** — Run `rg -n "ptp-telemetry-start" skills/ commands/`. Expected: **no hits**. This
      is the "no inversion" check inverted — it must go from zero hits to only invocation-edge hits.
- [x] **Step 1.4** — Record the `0044_01` sentinel baseline, so Task 6 can prove the registry and the
      partition survived:

```bash
rg -o "ptp-telemetry:anchor id=[a-z0-9-]+ class=[a-z]+( owner=[a-z]+)?" skills/ptp-telemetry/SKILL.md | sort
```

      Save the output. Task 6 re-runs it and asserts the **only** difference is §14.1's row changing
      from `class=leaf owner=start` to `class=substrate` — no id added, removed, or renamed. Also read
      `## 0`'s anchor registry rows for `start-methodology`, `lifecycle-identity-idempotence`,
      `lockfile-self-heal`, `lifecycle-status-read`, `sink-lifecycle`, `auto-start-preamble`,
      `receiver-identity-wire-contract`, and `receiver-write-path`, which are the anchors the leaf
      will cite.

---

## Task 2 — Create `skills/ptp-telemetry-start/SKILL.md`

**Files:** Create `skills/ptp-telemetry-start/SKILL.md`.

**Interfaces:**
- Consumes: the substrate sections listed in `design.md` §5 (cited, never copied).
- Produces: the skill name `ptp-telemetry-start`, which Task 3 and Task 5 invoke.

- [x] **Step 2.1** — Copy the frontmatter *shape* from an existing leaf-style skill (e.g.
      `skills/ptp-master/SKILL.md`) so the `name` / `description` fields match the repo's convention.
      Write a `description` scoped to exactly one job: *bring this store's OTLP receiver up manually,
      idempotently; delegates every shared lifecycle contract to `ptp-telemetry`.*
- [x] **Step 2.2** — Write `## Purpose`: one paragraph, then the explicit **non-ownership** list —
      not the identity/health wire contract, not the auto-start preamble, not the receiver executable,
      not `stop`, not `status`, not `setup`.
- [x] **Step 2.3** — Write the `## Substrate dependencies` list **`0044_01`'s LR-4 requires every
      extracted leaf to open with**, as the citation table of `design.md` §5. Each row names an
      **anchor id** in the LR-3 cross-file form `` `ptp-telemetry` [anchor-id] ``, with the section
      number and a short gloss in parentheses — never a bare title or `§N` as the citation:
      `[receiver-identity-wire-contract]` (§9.2, the identity/health wire contract);
      `[receiver-write-path]` (§9.3, the write path and the managed `.gitignore` policy);
      `[otlp-receiver]` (§9.1, where the receiver script lives plus the "cannot be located" non-fatal
      refusal — substrate because §15 resolves the same script, `design.md` §2.1);
      `[start-methodology]` (the retained §14.1 substrate stub, which holds the lockfile path and
      field contract — `design.md` §2.2); `[lifecycle-identity-idempotence]` (§14.2's
      identity-not-occupancy claim and single-listener / single-writer invariant **and** §14.3's three
      named lockfile states, which that same anchor governs); `[lockfile-self-heal]` (§14.4, the
      self-heal and the reload-after-probe rule); `[lifecycle-status-read]` (§14.7's hard lifecycle
      rules and §14.8's invocation lines, which that anchor governs); `[auto-start-preamble]` (§15,
      including §15.8's `preamble`-action vocabulary). **Derive each anchor by `0044_01`'s
      innermost-region rule — the nearest preceding sentinel at the same or shallower depth — not by
      the nearest numbered ancestor: §14.3, §14.7, and §14.8 carry no sentinel of their own and are
      therefore NOT `[sink-lifecycle]` (`design.md` §5).** Every anchor the body cites
      must appear in this list, and the list must name no anchor the body does not use.
- [x] **Step 2.4** — Write `## The start sequence, in fixed order` with the seven steps of
      `design.md` §5, each carrying its rationale, **and with `design.md` §5's absent-lockfile branch
      stated explicitly** — the cold start is the common case and the steps below read against a
      lockfile that exists. State it as: read the lockfile once up front; when it is **absent**, skip
      step 2 (a migration conflict needs a *recorded* port) and probe the **configured** port only —
      an **unserved** port falls straight through to steps 5–7, while a port that **answers** is
      **not** treated as "nothing is running" but is reloaded and verified per step 3, because the
      receiver repairs its own lockfile before answering any probe
      (`` `ptp-telemetry` [lockfile-self-heal] ``). Never launch on an absent lockfile plus a served
      port. Then the seven steps:
      1. mode gate — not `on` → refuse **non-fatally**, naming `telemetry.mode`, so the manual path
         cannot bring up a receiver the gate would forbid from writing;
      2. port-migration check — **before** the configured-port probe, inside `start` itself, never
         delegated to the preamble, because a port change is exactly when the configured port probes
         free. The `migration-conflict` **condition** is cited from
         `` `ptp-telemetry` [lifecycle-identity-idempotence] `` (§14.3's state list, which that anchor
         governs) and never restated here (LR-1);
         this step owns only the ordering and the verb. Establishing a **live, identity-matching**
         receiver requires probing the lockfile's
         **recorded** port, and that probe can itself trigger the self-heal — so **reload the
         lockfile and re-verify against the reloaded contents, per
         `` `ptp-telemetry` [lockfile-self-heal] `` (§14.4), before deciding or
         reporting `migration-conflict`** — cite the rule; do **not** enumerate the fields it
         compares. That rule states the obligation for deciding to
         start, to stop, **or to report a conflict**; step 3 is not its only application;
      3. identity probe — verify against the **reloaded** lockfile per
         `` `ptp-telemetry` [receiver-identity-wire-contract] `` (§9.2); do **not** restate which
         fields that contract compares. Decide per
         `` `ptp-telemetry` [lifecycle-identity-idempotence] `` (§14.2) — **cite** its
         identity-not-occupancy principle and its single-listener / single-writer invariant, both of
         which stay in substrate, and state only the per-answer branches here. The conflict branch
         is scoped to a **served** port, exactly as §14.2 scopes it: a served port whose answer
         **verifies** is a no-op reporting the existing pid; a served port whose answer does **not**
         verify is a non-fatal conflict naming `telemetry.port`, and no second listener is started on
         it. An **unserved** port is **not** a conflict — it falls through to step 4 and on to the
         launch. Do not write "anything else is a conflict" unqualified; that would make every ordinary
         cold start a refusal;
      4. stale lockfile — the substrate's `stale` state, cited as
         `` `ptp-telemetry` [lifecycle-identity-idempotence] `` (§14.3), which already carries the
         treated-as-absent-and-replaced rule and its rationale. **Cite it; do not restate it** — this
         step adds only that `start` is the actor and where the replacement sits in the fixed order
         (`design.md` §3's admitted asymmetry, which scopes the exclusivity claim for this one state);
      5. managed `.gitignore` reconciliation — **before the lockfile is created**, per
         `` `ptp-telemetry` [receiver-write-path] `` (§9.3)
         (do not restate the managed lines), because whoever creates the file protects it;
      6. launch, and a bind failure **reported** rather than silently retried, naming `telemetry.port`;
      7. lockfile write — **per the substrate field contract**, cited as
         `` `ptp-telemetry` [start-methodology] `` (the retained §14.1 stub); do **not** re-enumerate
         the fields.
         State that it is the **last** step, **after** the launch, because that contract requires
         **process metadata that does not exist until the process does** — say it that way, without
         naming the fields — so a bind failure leaves no lockfile behind. §14.1's only ordering constraint
         (*"Before it writes that lockfile, `start` performs the … reconciliation"*) is preserved by
         step 5 and is **not** a claim that the write precedes the launch.
- [x] **Step 2.5** — Write `## Terminal outcomes`: `started`, `already-listening`, `refused`,
      `start-failed`, each with what to relay. State that these are the executable's values, which
      this skill documents rather than defines.
- [x] **Step 2.6** — Write `## Running it`: reference `skills/ptp-workflow-cache-heal/SKILL.md`
      **directly** (not via the substrate) for the CRLF self-heal before the session's **first** real
      launch — reference it, never inline its command body, and note that the substrate keeps its own
      reference for the preamble's launch of the same script (`design.md` §2.1), which is an
      invocation edge and not a duplicated rule. Then the single line:

```
node <plugin>/scripts/ptp-otel-sink.js start --repo <repo root>
```

      and note that the **auto-start path is not this line**: the preamble runs the executable's own
      `preamble` action — cited as `` `ptp-telemetry` [auto-start-preamble] `` (§15.8) per LR-3, not as
      a bare `§15.8` — and records `started_by=auto` itself, so the leaf documents the
      `--started-by` flag's existence only to say it is not this path's (`design.md` §4). Do **not**
      copy §14.8's `# add --started-by auto from §15` comment into the leaf — it reads as an
      instruction to the manual path, which never sets it.
- [x] **Step 2.7** — Write `## Hard rules` with exactly the seven start-scoped rules of
      `design.md` §7, **preserving its two-part split**: rules 1–4 are *applied* rules that state only
      what this action does and **cite** the substrate anchor holding the rule itself (LR-1 — a leaf
      restates no substrate normative statement); rules 5–7 are leaf-owned and stated outright. Do
      **not** collapse an applied rule back into a restatement of the substrate sentence, and add
      nothing beyond the seven — anything broader belongs to §14.7.
- [x] **Step 2.8** — Re-read the finished file against `design.md` §5 and confirm it contains **no**
      wire-contract fields, **no** preamble steps, **no** `stop` prose, and **no** lockfile field
      enumeration.

---

## Task 3 — Create `commands/telemetry-start.md`

**Files:** Create `commands/telemetry-start.md`.

**Interfaces:**
- Consumes: the skill name `ptp-telemetry-start` from Task 2.
- Produces: the `/ptp:telemetry-start` command surface.

- [x] **Step 3.1** — Copy the structural shape of `commands/telemetry.md` (frontmatter with
      `description` + `argument-hint`, a short body, `## Steps`, `## Hard rules`).
- [x] **Step 3.2** — Write the frontmatter: a one-sentence `description`, and an `argument-hint`
      stating the command takes **no** argument.
- [x] **Step 3.3** — Write `## Steps` with exactly two: (1) invoke the `ptp-telemetry-start` skill via
      the Skill tool; (2) **STOP** when the skill reports its terminal outcome. State that an
      unexpected argument is reported as unsupported **without writing anything**.
- [x] **Step 3.4** — Write `## Hard rules`: takes no argument and no selector; starts nothing else and
      stops nothing; runs **no auto-start preamble** (it does not use `ptp-run-at-model`, which is what
      keeps `/ptp:telemetry*` from starting a process as a side effect); no branch guard, no
      `openspec validate`, no git write; and **never restate the skill's contract here**.
- [x] **Step 3.5** — Confirm the file is under ~40 lines. If it is longer, contract text has leaked in
      from Task 2 — move it back.

---

## Task 4 — Remove the start-action prose from the substrate and promote the third lockfile state

**Files:** Modify `skills/ptp-telemetry/SKILL.md` (§14 region only).

**Interfaces:**
- Consumes: the region map in `design.md` §2 and the state table in `design.md` §3.
- Produces: the substrate section titles the leaf cites, and the `migration-conflict` state name that
  slice 0044_05 and §15.1 step 2 will cite.

- [x] **Step 4.1** — In §14.3 (*Two lockfile states, never conflated*), promote the port-migration
      **rule** into the state list as a third named state, `migration-conflict`, defined **by its
      condition only**, exactly as the *Definition (substrate)* column of `design.md` §3 words it: the
      lockfile verifies a live, identity-matching receiver for this store on a **different** port than
      the resolved `telemetry.port`. **Do not fold any per-action verb into the definition** — "start
      nothing", "leave the lockfile intact", and "report that it must be stopped first" are what
      `start` *does* on encountering the state and belong to the leaf's step 2 (`design.md` §3's
      *What `start` does* column); §15.1 step 2 already states the preamble's own equivalent actions
      inline and keeps them. A substrate definition that carried the verb would duplicate a start rule
      and break Goal 4. Retitle the subsection to match (it now defines three states). Keep the `stale`
      and `live-non-matching` definitions **unchanged in substance**. Both are already
      condition-plus-consequence in the source; leave *their* wording alone. For `live-non-matching`
      the consequence is `stop`'s and `status`'s; for `stale` it is start-facing and stays anyway,
      because it is part of the state's meaning that `stop`, `status`, and the preamble all read —
      the exclusivity claim is scoped accordingly in `design.md` §3 and in the spec delta, and the
      strict condition-only treatment applies **only** to `migration-conflict`, the state this slice
      is introducing.
- [x] **Step 4.2** — From that same paragraph, remove only the **`start`-ordering** sentences ("runs
      inside `start` itself, before the port probe", and its rationale) — they now live in the leaf's
      step 2. The rule itself stays, as promoted in Step 4.1. §14.3 is substrate (governed by §14.2's
      sentinel); this removes a start **verb** and leaves the **condition**, so §14.3's class,
      governing sentinel, and coverage are all unchanged.
- [x] **Step 4.3** — In §14.1, delete the start-action prose (background launch, the `.gitignore`
      ordering, the mode refusal, the bind-failure report) and replace it with a one-line pointer: the
      start action is defined in `skills/ptp-telemetry-start/SKILL.md`. **Leave any lockfile field
      enumeration exactly where it is** — it is contract text, not action prose.

      **Retain the heading, the number, and flip the sentinel** (`design.md` §2.2). `0044_01` freezes
      numbering, so `### 14.1` and its number stay — both bundled scripts cite `§14.1` and neither is
      edited by any slice. Because the retained body is substrate contract text, this is `0044_01`'s
      **retained-stub** form, not its plain redirect stub: change §14.1's sentinel from
      `<!-- ptp-telemetry:anchor id=start-methodology class=leaf owner=start -->` to
      `<!-- ptp-telemetry:anchor id=start-methodology class=substrate -->` (`owner` is dropped because
      `0044_01` requires it **iff** `class=leaf`), and update that **one** registry row in `## 0` so
      its class/owner cells match. **Do not rename the id, do not add a row, do not delete a row** —
      the registry↔sentinel bijection must still hold. Carry the id `start-methodology` unchanged into
      `skills/ptp-telemetry-start/SKILL.md` as the extracting slice is obliged to; ids are unique
      *within* a file, so the stub and the leaf may both carry it. If `0044_01`'s applied text already
      moved the field enumeration into a substrate home of its own, leave §14.1 a plain redirect stub
      and make **no** sentinel or registry edit at all.

      **The opening sentence is fused and must be split, not deleted whole.** On `master` it reads
      *"Launches the receiver in the background and writes the lockfile at
      `<telemetry.root>/.ptp-otel-sink.pid` — …in the store root… — recording: `pid`, `port`, …"*, so
      one sentence carries the **verb** (background launch) and two pieces of **contract** the spec
      requires substrate to state: the lockfile **path** (*"the path SHALL be stated rather than
      implied"*) and the **field enumeration**. Remove only the leading launch clause and rewrite the
      remainder as a standalone declarative — the lockfile **is** `<telemetry.root>/.ptp-otel-sink.pid`
      (store root, so it follows a customized `telemetry.root`) and records `pid`, `port`, … —
      preserving the path, every field, and the store-root rationale verbatim. Deleting the sentence
      whole is a contract loss; copying it into the leaf is a duplication. If 0044_01 already relocated
      this enumeration elsewhere in substrate, take the same split against wherever §14.1 now ends up
      and never re-create a second copy.
- [x] **Step 4.4** — In §14.2, delete the *decision procedure* (how `start` probes and what it does on
      each answer) and **retain** the section's class, its title claim — idempotence is by **identity,
      not occupancy** — and the invariant paragraph: one listener per store while the lockfile is
      intact, the "with the lockfile deleted and the port then changed" qualification, and the
      unconditional single-**writer** guarantee via the port-drift gate. §14.7 quotes this — confirm
      that quotation still resolves.

      §14.2 is `0044_01` substrate (`[lifecycle-identity-idempotence]`, anchored substrate precisely
      because the by-identity rule is shared by `start`, `stop`, and `status`). **Its sentinel and
      class do not change**: what leaves is start's per-answer **verb**, and the shared principle plus
      the invariant — the part `stop` and `status` read — stays and is what the leaf cites. If a
      sentence cannot be removed without taking the shared principle with it, leave it in substrate
      and have the leaf cite it; a smaller leaf is correct, a hollowed substrate is not.
- [x] **Step 4.5** — In §14.8 (*Running them*), remove the `start` invocation line and the start action
      values (both now in the leaf), and leave a pointer for `start`. **Keep the CRLF-self-heal
      paragraph in substrate** — §15's preamble launches the same script and §15.8 carries no heal
      reference of its own, so removing it would strand the auto-start path or force §15 to cite the
      leaf (`design.md` §2.1). Reword only if it now reads as start-exclusive: it applies before the
      session's first real launch of the receiver by any path.
      **Leave the `stop` and `status` lines and the `not-stopped` paragraph untouched** — 0044_05 and
      0044_02 own those. §14.8 is substrate too (governed by §14.6's `[lifecycle-status-read]`
      sentinel); this removes start's invocation line and action values only, and adds **no** sentinel
      — the pointer left for `start` is an LR-5 invocation edge with no normative load.
- [x] **Step 4.6** — Verify §14.4, §14.5, §14.6, §14.7, §15, §9.2, and §9.3 are unmodified:

```bash
git diff --stat skills/ptp-telemetry/SKILL.md
git diff skills/ptp-telemetry/SKILL.md
```

      Every hunk must fall inside §14.1, §14.2, §14.3, §14.8, the single §15.1-step-5 rewording of
      Step 4.7, or the **one** `## 0` anchor-registry row Step 4.3 updates. Any hunk outside those is
      a mistake — revert it.
- [x] **Step 4.7** — Re-read §15.1 steps 2 and 5 and confirm each still resolves against substrate
      text alone (step 2 → the `migration-conflict` state; step 5 → §14.2's retained invariant). If
      either now needs the leaf, fix it in substrate — never by citing the leaf (`design.md` §4).

      **Step 2 requires no edit**: its existing `(§14.3)` citation resolves to the promoted state list,
      and its preamble-specific actions stay inline. Replacing its restated condition with the state
      **name** is *optional* and, if taken, falls under the same §15 exception as the step-5 repair.

      **Step 5 needs the one permitted §15 edit.** It reads *"Otherwise perform the §14 idempotent
      start with `started_by=auto`"*, and after Step 4.4 §14 no longer contains a start procedure for
      that phrase to name. Reword it — and only it — to run the executable's own **`preamble`** action
      (§15.8), idempotent under §14.2's retained single-listener invariant and the §14.3 states,
      recording `started_by=auto`. **No behavior change, no leaf citation, nothing else in §15
      touched.** This is the sole exception to the "do not touch §15" constraint above, and it exists
      because this slice's own removal created the dangling reference.

---

## Task 5 — Rewire the router's `start` arm

**Files:** Modify `commands/telemetry.md`.

- [x] **Step 5.1** — `commands/telemetry.md` has **no per-subcommand step**: Step 1 is a single generic
      instruction to invoke the `ptp-telemetry` skill "naming the subcommand from `$ARGUMENTS` — one of
      `status`, `report`, `analyze`, `setup`, `start`, `stop`, `export`", and Steps 2–4 are
      `report`/`analyze`/STOP. So the edit is **not** "retarget an arm" but "add one conditional
      branch": amend Step 1 so that when the parsed subcommand is **`start`** the command invokes the
      **`ptp-telemetry-start`** skill (which takes no further argument), and for every other
      subcommand it invokes `ptp-telemetry` exactly as today. Do not renumber the steps, do not touch
      Steps 2–4, do not alter the omitted-argument-means-`status` rule or the
      unsupported-subcommand-writes-nothing rule, and add no contract text.
- [x] **Step 5.2** — Update the subcommand table's `start` row only if it now misstates where the
      methodology lives. Do **not** expand it with contract text.
- [x] **Step 5.3** — Re-read the four `start`-naming `## Hard rules` bullets (the `status`/`export`
      never-start rule, the setup/start asymmetry, the preamble rule, and the branch-guard rule) and
      confirm each is still accurate. They should need no change; if one now points at the wrong file,
      retarget the pointer and nothing else.
- [x] **Step 5.4** — Confirm `/ptp:telemetry start` still describes identical behavior to
      `/ptp:telemetry-start` — the change is delegation-target-only.

---

## Task 6 — Verification (maps 1:1 to `proposal.md` § Success criteria)

**Files:** none modified.

- [x] **Step 6.1** *(criterion 1)* — Confirm `skills/ptp-telemetry-start/SKILL.md` and
      `commands/telemetry-start.md` exist and that the skill's `## Purpose` carries the non-ownership
      list.
- [x] **Step 6.2** *(criterion 2)* — Confirm the substrate still carries the identity/health wire
      contract, the three named lockfile states, the self-heal and reload rule, the hard lifecycle
      rules, and the auto-start preamble, and no longer carries start-action prose **in the §14
      region**. Two start-naming retentions are expected and are **not** failures (`design.md` §2.1):
      §9.1's script-location rule and its "cannot be located" refusal, and §14.8's CRLF-heal paragraph.
      Confirm both are still present and byte-identical apart from any rewording Step 4.5 allowed.
- [x] **Step 6.3** *(criterion 3 — no dependency inversion)*:

```bash
rg -n "ptp-telemetry-start" skills/ptp-telemetry/SKILL.md
```

      Every hit must be an **invocation-edge mention** (a pointer saying where the start action is
      performed). A hit that a definition depends on is a failure — move the definition back to
      substrate.
- [x] **Step 6.4** *(criterion 4)* — `rg -n "ptp-telemetry-start" commands/telemetry.md` shows the
      rewired `start` arm.
- [x] **Step 6.5** *(criterion 5 — exclusivity)* — Re-run Task 1's baseline command:

```bash
rg -n "already-listening|start-failed|port-migration|started_by=auto|bind failure" skills/ commands/
```

      Each **definition of the manual `start` action** must now have exactly one home. Expected
      exceptions, which are not duplications: `started_by=auto` in §15.1 step 5 (the preamble's own
      flag); the `start` mentions in `commands/telemetry.md` and §14.7; and — the one that will
      otherwise read as a failure — **§15.8's own action vocabulary**, which contains
      `already-listening` and `start-failed` for the `preamble` action of the executable. Those are the
      **preamble's** outcome values, not the start skill's; §15 is untouched by this slice and both
      vocabularies are documented from the one executable. Exclusivity is asserted over the start
      action's *rules and outcomes*, never over the bare strings.
- [x] **Step 6.6a** — Confirm the leaf states the **absent-lockfile branch** (Step 2.4): the skipped
      migration check, the configured-port-only probe, the unserved fall-through to launch, and the
      served-port reload-and-verify that never launches. A leaf that only describes the
      lockfile-present path is incomplete.
- [x] **Step 6.6** *(no loss; proposal criterion 5's seven steps)* — Walk the leaf's seven steps and four outcomes against §14.1–14.3 and
      §14.8 as they read on `master` (`git show master:skills/ptp-telemetry/SKILL.md`) and confirm
      every behavior survived exactly once.
- [x] **Step 6.7** *(criterion 6 — `0044_01` reference-contract compliance)* — Confirm all four:
      the leaf opens with a `## Substrate dependencies` list (LR-4) whose anchors are exactly the ones
      its body cites; every cross-file citation of the shared skill in
      `skills/ptp-telemetry-start/SKILL.md` and `commands/telemetry-start.md` uses the
      `` `ptp-telemetry` [anchor-id] `` form (LR-3), with any `§N` appearing only as a parenthetical
      gloss (`rg -n "§[0-9]" skills/ptp-telemetry-start/ commands/telemetry-start.md`); the leaf
      restates no retained substrate rule (LR-1); and every `ptp-telemetry-start` mention left in the
      shared skill is a non-normative invocation edge (LR-5, Step 6.3).
- [x] **Step 6.8** *(criterion 7 — numbering and sentinels)* — Re-run Step 1.4's baseline:

```bash
rg -o "ptp-telemetry:anchor id=[a-z0-9-]+ class=[a-z]+( owner=[a-z]+)?" skills/ptp-telemetry/SKILL.md | sort
rg -n "^#{2,3} 14\." skills/ptp-telemetry/SKILL.md
```

      The sentinel set must differ from the baseline in **exactly one** row — `start-methodology`
      going `class=leaf owner=start` → `class=substrate` — with no id added, removed, or renamed, and
      the `## 0` registry must still be in bijection with it. The heading list must still show
      **14.1 through 14.8** with no renumbering and no vacated number, and the new skill must carry the
      id `start-methodology`.
- [x] **Step 6.9** *(criterion 8)*:

```bash
npx -y openspec validate 0044_04_telemetry-start-leaf --strict
```

      Expected: passes.
- [x] **Step 6.10** — Report the result. Do **not** commit; do **not** archive.
