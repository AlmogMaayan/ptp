# Design — 0044_04_telemetry-start-leaf

## 1. The dependency graph this slice must preserve

```
  ptp-run-at-model ──▶ §15 auto-start preamble ──┐
  scripts/ptp-otel-sink.js ──────────────────────┤
  export / status / stop leaves ─────────────────┼──▶ skills/ptp-telemetry/SKILL.md   (SUBSTRATE)
  commands/telemetry.md ── all other subcommands ┘            ▲
        │                                                     │ cites (contract edge, one direction
        │ subcommand == "start"   (invocation edge)            │ only — leaf ▶ substrate, never back)
        │                                                     │
        ├──────────────────────┐                              │
  commands/telemetry-start.md ─┴──▶ skills/ptp-telemetry-start/SKILL.md ──┘   (LEAF, new)
```

Two edge kinds, and only one of them may point substrate → leaf:

| Edge | Meaning | Substrate → leaf? |
|---|---|---|
| **contract** | "X is defined over there" | **Forbidden.** Every substrate consumer would transitively load a leaf. |
| **invocation** | "when the user asks for `start`, run that skill" | Permitted — it is exactly what a router arm is. |

Today the substrate has one place that could become a contract edge: **§15.1 step 2**, which cites the
port-migration check, and **§15.1 step 5**, which says "perform the §14 idempotent start with
`started_by=auto`". Section 3 below resolves both without a leaf citation.

## 2. Region map of the §14 sink-lifecycle section

The **Class** column is `0044_01_telemetry-substrate-core`'s converged anchor registry, quoted, not
re-derived — this slice changes exactly one cell in it (§14.1's, on extraction; §2.2). Line numbers
are as of `master` **before** `0044_01` lands; `0044_01` inserts a `## 0` section and 60 sentinel
lines ahead of §14, so every number below shifts and none of them is a locator the apply step may
rely on. The apply step matches on the **anchor sentinel** (`id=…`) first and the section title
second; `§N` is used only to name a section in prose.

| Region | Class (`0044_01`) | Lines (pre-`0044_01`) | Disposition | Owner after this slice |
|---|---|---|---|---|
| §14 head + ASCII state diagram | substrate `[sink-lifecycle]` | 1312–1321 | keep | substrate |
| §14.1 `start` | **leaf** `[start-methodology]` `owner=start` | 1323–1343 | **action prose moves**; the lockfile **path + field enumeration** stays and the heading/number are retained as a **substrate stub** (§2.2) | leaf → substrate stub |
| §14.2 Idempotence is by *identity*, not occupancy | substrate `[lifecycle-identity-idempotence]` | 1345–1360 | **start's per-answer branches move**; the section keeps its class, its title claim (identity, not occupancy) and the single-listener / single-writer invariant with its "while the lockfile is intact" qualification | substrate (verb removed) |
| §14.3 Two lockfile states, never conflated | substrate (governed by §14.2's sentinel) | 1362–1374 | the two state definitions **stay** and gain a third; the migration paragraph's **start-ordering sentences** move | substrate (verb removed) |
| §14.4 The receiver repairs its own lockfile | substrate `[lockfile-self-heal]` | 1376–1403 | keep, untouched | substrate |
| §14.5 `stop` | **leaf** `[stop-methodology]` `owner=stop` | 1405–1416 | untouched by this slice | 0044_05 |
| §14.6 `status` — read-only | substrate `[lifecycle-status-read]` | 1418–1445 | untouched by this slice | 0044_02 |
| §14.7 The hard lifecycle rules | substrate (governed by §14.6's sentinel) | 1447–1462 | keep, untouched | substrate |
| §14.8 Running them | substrate (governed by §14.6's sentinel) | 1464–1487 | the **start** invocation line and start's four action values move; the **CRLF-heal sentence stays** (§2.1 below); the stop/status lines and the `not-stopped` paragraph stay | substrate (verb removed) |

**Verbs move; nouns and classes do not.** Three of the rows above remove text from a region
`0044_01` classified **substrate** (§14.2, §14.3, §14.8). That is not a re-classification and not a
substrate carve-out: what leaves is a *verb* — what `start` does on encountering a state — and what
stays is every *noun* the verb is evaluated against. No region changes class, no sentinel is added or
deleted, and `0044_01`'s registry↔sentinel bijection and total-coverage partition hold unedited. The
one exception is §14.1, whose row §2.2 handles explicitly.

**LR-1 falls out of the same line.** Because the retained substrate text is normative, the leaf
**cites** it rather than re-wording it: `[lifecycle-identity-idempotence]` for the identity-not-
occupancy principle, the three-state vocabulary for the states, `[lockfile-self-heal]` for the
reload-after-probe obligation, `[receiver-identity-wire-contract]` for what verification compares,
and `[receiver-write-path]` for the managed-`.gitignore` policy. The leaf states only the *order* and
the *branches* — its own verb.

Nothing outside §14 is edited in the substrate except **one sentence**: §15.1 step 5's dangling
*"the §14 idempotent start"* phrase, reworded (§4 below). §9.1, §9.2, §9.3, and the rest of §15 are
read-only for this slice.

### 2.1 Two start-naming sentences that stay in substrate

The cut rule (proposal § Design) moves a paragraph **iff** (1) it is only reachable by performing the
action **and** (2) nothing substrate-resident and no other action needs to cite it. Two sentences name
`start` and still fail condition (2), so they stay:

| Sentence | Where | Why it stays |
|---|---|---|
| The CRLF self-heal instruction (`skills/ptp-workflow-cache-heal/SKILL.md`) before the first launch of the session | §14.8, first paragraph | The substrate-resident §15 preamble launches the **same** script (`ptp-otel-sink.js preamble`) and §15.8 carries no heal reference of its own. Moving the sentence would drop the protection from the auto-start path or force §15 to cite the leaf. |
| *"`start` resolves the script from the installed plugin directory … when it cannot be located, report a clear non-fatal error and start nothing"* | §9.1 (lines 542–544) | It is a **receiver-location** contract, not a start verb: §15's preamble resolves the same script from the same place, and §9.1 is 0044_01 substrate this slice does not edit. |

Consequence for the leaf: it **cites** the §9.1 rule (it is on the leaf's non-ownership list, §5) and it
references `skills/ptp-workflow-cache-heal/SKILL.md` **directly** — not via the substrate. Because the
heal is *defined* in neither file, two references to a third skill are two invocation edges and not a
duplicated rule, so the exclusivity check of §9 counts one **definition** each.

Consequence for the goals: "the substrate carries no start-action prose" is scoped to the **§14
region**, with these two sentences named as deliberate retentions (proposal Goal 2, tasks Step 6.2).

### 2.2 §14.1 is retained as a **substrate** stub, not a plain redirect stub

`0044_01` §5 places §14.1 in the list of leaves that "keep the plain redirect stub" — a heading, its
number, and one line naming the new skill — on the reading that a leaf with no substrate `###` inside
it holds no substrate text. §14.1 is the one place that reading does not hold: its **opening sentence
is fused**, carrying the background-launch **verb** and, in the same breath, the lockfile **path**
(`<telemetry.root>/.ptp-otel-sink.pid`, in the store root) and the full **field enumeration** — which
`0044_01`'s own spec names as substrate ("the lockfile/state contract") and which §15.5's
pid-reuse guard and `[lockfile-self-heal]`'s "every field the original carried" both depend on.

So §14.1 takes `0044_01`'s **retained-stub** treatment (its LR-5 clause), applied to inline substrate
prose rather than to a substrate `###` — the same remedy for the same failure, and the only reading
that satisfies frozen numbering and the substrate lockfile contract at once:

- the heading `### 14.1` and its **number** are retained (frozen numbering; both bundled scripts cite
  `§14.1` and neither is edited by any slice);
- its sentinel flips `class=leaf owner=start` → `class=substrate`, `owner` dropped per `0044_01`'s
  "`owner` iff `class=leaf`" rule, and that one registry row's class/owner cells are updated to match;
  no id is added, deleted, or renamed, so the bijection still holds;
- the **id `start-methodology` is unchanged** and is carried into `skills/ptp-telemetry-start/SKILL.md`
  as `0044_01`'s reference contract obliges an extracting slice to do — the same
  stub-id-plus-leaf-id arrangement `0044_03` records for `setup-methodology`, and consistent because
  `0044_01` scopes id uniqueness to *within a file*;
- the body is the split contract sentence (path + fields + the store-root rationale, verbatim) plus
  **one** pointer line naming `ptp-telemetry-start` as the performer — an LR-5 invocation edge
  carrying no normative load.

**Why not the two obvious alternatives.** This is a deliberate, recorded extension of `0044_01`'s
rule, not an oversight, and the alternatives are worse:

- *Keep §14.1 leaf-classified and take the plain redirect stub, letting the path + field enumeration
  travel into the leaf.* Rejected: `[lockfile-self-heal]` ("**every** field the original carried") and
  §15.5's pid-reuse comparison are **substrate** rules that would then depend on a leaf — precisely the
  inversion `0044_01`'s LR-5 forbids and this slice's §1 is built to prevent.
- *Keep §14.1 leaf-classified but have the stub retain the contract text anyway.* Rejected: substrate
  contract text sitting inside a `class=leaf owner=start` region is exactly the hazard the class map
  exists to remove — `0044_09`, or any tooling reading the sentinels, would be entitled to carry it off.

**What the flip does not cost.** `0044_01`'s "every subcommand SHALL own at least one `class=leaf`
region" requirement is stated so that "each later extraction slice has an explicit cut line". `start`
owns that cut line for the whole life of the requirement — it is what this slice cuts along — and the
flip happens **as** the extraction completes, once the methodology lives in
`skills/ptp-telemetry-start/SKILL.md` and there is nothing left in the monolith for a leaf class to
protect. The same is true of every leaf in the epic: after extraction a stub is not leaf methodology.

**The stub's pointer line is not an LR-5 anchor citation.** `0044_01` §5 defines a redirect stub's
body as "a single line naming the skill the methodology moved to", and its LR-5 retained-stub clause
as "plus one pointer line to the new skill" — neither requires an anchor, because the pointer names a
**file**, not a section. LR-5's "only through a registered anchor" governs substrate prose that cites
a **leaf section**; the stub cites no section. This slice creates no substrate→leaf section citation
at all.

Recorded here for `0044_09` in the same way `0044_01` recorded its §12.1 / §13.2 promotions. If
`0044_01`'s applied text has already carved the field enumeration out of §14.1 into a substrate home
of its own, this treatment degrades to `0044_01`'s plain redirect stub and the sentinel flip is
dropped — the enumeration is never duplicated and never moved twice.

## 3. The three named lockfile states

§14.3 today defines two states in prose and then states the port-migration case as a separate
paragraph attached to `start`. This slice promotes that paragraph's **rule** into the state list, so
the list reads as a closed vocabulary of three:

| State | Definition (substrate) | What `start` does (leaf) | What `stop` does (0044_05) |
|---|---|---|---|
| `stale` | recorded process not live **and** recorded port unserved | treat as absent; replace | report stale; remove nothing automatically |
| `live-non-matching` | recorded port served by a listener that does not verify | report a conflict; start nothing | report mismatched; terminate nothing |
| `migration-conflict` | the lockfile verifies a **live, identity-matching** receiver for this store on a **different** port than the resolved `telemetry.port` | start nothing, leave the lockfile intact, report that it must be stopped first — checked **inside `start`, before the port probe** | (out of scope for this slice) |

**The columns are the cut.** Only the *Definition (substrate)* column becomes substrate text: a state
is defined by its **condition**, never by what an action does about it. The *What `start` does* column
is leaf text and the *What `stop` does* column is 0044_05's. Folding "start nothing / leave the
lockfile intact / report" into the substrate definition would put a start rule in two files and break
Goal 4; §15.1 step 2 already states the preamble's own equivalent actions inline and keeps them.
**One admitted asymmetry, scoped rather than papered over.** `stale` and `live-non-matching` read as
condition-plus-consequence in the source today, and this slice leaves their wording **unchanged** —
including `stale`'s "*treated as absent and replaced*". For `live-non-matching` the consequence is
`stop`'s and `status`'s and raises no question; for `stale` it is start-facing, so the exclusivity
claim is scoped precisely: the **state's consequence** ("a stale lockfile is one that may be replaced
rather than one that blocks") is part of the state's *meaning* and stays substrate, where `stop`,
`status`, and the preamble also read it; what the leaf owns is that **`start` is the actor** and
**where in its fixed order** the replacement sits. The leaf therefore cites the state and adds only
that, and neither file states the other's half. Only `migration-conflict`, which this slice is
introducing, gets the strict condition-only treatment — rewriting `stale`'s two settled neighbours to
match would churn text `0044_02` and `0044_05` both read, for a distinction their slices can draw.

This promotion is what makes the whole split possible:

- **§15.1 step 2** needs **no edit**: it already cites `(§14.3)` by section and states its own
  preamble-specific actions inline, and after the promotion that section *is* the three-state list, so
  the citation resolves to the state rather than to a paragraph attached to `start`. Replacing its
  restated condition with the state **name** (`migration-conflict`) is *permitted but optional*, under
  the same one-sentence §15 exception as §4's step-5 repair; its actions stay where they are either way.
- **§14.5** (`stop`) and **§14.6** (`status`) keep a substrate vocabulary for the states they report.
- The **leaf** cites the same names and adds only the per-action verb.

The rule is a restatement, not an invention: the substance already exists in §14.3's migration
paragraph and in the spec's *"Before probing the configured port, `start` SHALL apply the
**port-migration check**"*. Only its *placement* and *name* change.

## 4. §15's two potential contract edges, resolved

**Step 2 (the migration check).** Resolved by §3 — the rule is substrate-resident under a name, and
step 2's existing `(§14.3)` citation resolves to it unchanged, so **no §15 edit is required** for this
edge; naming the state there is an optional tidy, not a dependency fix.

**Step 5 ("perform the §14 idempotent start with `started_by=auto`").** The preamble does not call the
leaf skill; it invokes a *different* action of the same executable
(`node … ptp-otel-sink.js preamble --repo <root>`), and the executable carries the one implementation
of idempotence — the substrate already states this discipline as *"`scripts/ptp-otel-sink.js` carries
the one executable implementation"*. So step 5 keeps its own wording and cites the substrate
single-listener invariant (§14.2's retained half). The preamble therefore acquires **no** dependency
on the leaf, and the leaf and the preamble stay two prompts that invoke two actions of one script and
agree because the script makes them agree.

One consequence must be handled rather than assumed away: step 5's **phrase** *"perform the §14
idempotent start"* names a §14 *procedure* that this slice removes. Keeping the invariant is what makes
the preamble independent of the leaf; it does not keep that phrase pointing at anything. So this slice
makes the **one** permitted edit to §15 — a pure rewording of that phrase, with no behavior change: step
5 runs the executable's own `preamble` action, which is idempotent under §14.2's retained single-listener
invariant and the §14.3 states, and records `started_by=auto`. That is a citation repair the removal
itself creates, and leaving it stale would be exactly the dangling-reference failure §1 forbids. §15 is
otherwise untouched.

This also means the leaf must **document** the executable's start contract rather than **define** it:
the four action values are the script's, and the leaf states what to relay for each.

## 5. Layout of `skills/ptp-telemetry-start/SKILL.md`

```
---
name / description frontmatter — scoped to "bring this store's OTLP receiver up"
---

# ptp-telemetry-start — the receiver start action

## Purpose
  one paragraph + an explicit NON-ownership list:
    not the identity/health wire contract, not the auto-start preamble,
    not the receiver executable, not stop, not status, not setup.

## Substrate dependencies            <- 0044_01 LR-4: the list every extracted leaf opens with
  a citation table naming ANCHOR IDS (0044_01 LR-3 cross-file form:
  `ptp-telemetry` [anchor-id]) — section titles/numbers are prose gloss only, never the citation:

    [receiver-identity-wire-contract]   the identity/health wire contract        (§9.2)
    [receiver-write-path]               the write path + managed .gitignore policy (§9.3)
    [otlp-receiver]                     where the receiver script lives + the
                                        "cannot be located" refusal              (§9.1, §2.1)
    [start-methodology]                 the lockfile path + field contract, retained in the
                                        monolith's §14.1 substrate stub          (§2.2)
    [lifecycle-identity-idempotence]    identity-not-occupancy; the single-listener /
                                        single-writer invariant (§14.2) AND the three named
                                        lockfile states (§14.3, which this anchor governs)
    [lockfile-self-heal]                the self-heal + the reload-after-probe rule (§14.4)
    [lifecycle-status-read]             the hard lifecycle rules (§14.7, which this anchor
                                        governs) and the invocation lines (§14.8)
    [auto-start-preamble]               the auto-start preamble incl. its own action
                                        vocabulary                                (§15, §15.8)

  Anchor-to-section mapping is 0044_01's innermost-region rule applied literally, NOT the
  nearest-numbered-ancestor: §14.3 and §14.7/§14.8 carry no sentinel of their own, so they are
  governed by the nearest preceding sentinel at the same or shallower depth — [lifecycle-identity-
  idempotence] (§14.2) and [lifecycle-status-read] (§14.6) respectively, NOT [sink-lifecycle] (§14).
  The pairing reads oddly (a "status read" anchor governing the hard lifecycle rules) and is
  nonetheless what the file's own rule yields; 0044_09 may re-anchor, this slice may not.
  [sink-lifecycle] itself is therefore cited only for §14's own head matter, and is omitted above
  because the leaf relies on none of it.

## The start sequence, in fixed order
  0. lockfile read       — read the store's lockfile ONCE up front and record whether it exists.
                            ABSENT is the ordinary cold-start case (and the state a deleted lockfile
                            leaves): there is no recorded port, so step 2 is SKIPPED, and no
                            recorded identity, so step 3 probes the CONFIGURED port only and step 4
                            has nothing to replace. See the absent-lockfile branch below.
  1. mode gate           — telemetry.mode ≠ on → refuse non-fatally, naming telemetry.mode
  2. port-migration check — before the configured-port probe; never delegated to the preamble; + why.
                            The migration-conflict CONDITION is cited from
                            `ptp-telemetry` [lifecycle-identity-idempotence] (§14.3, which that
                            anchor governs), never restated (LR-1).
                            Its own identity probe of the lockfile's RECORDED port can trigger the
                            self-heal, so reload and re-verify the lockfile (per
                            `ptp-telemetry` [lockfile-self-heal], fields not enumerated) before
                            deciding or reporting migration-conflict — that rule requires the reload
                            before deciding to start, to stop, OR to report a conflict.
  3. identity probe       — against the RELOADED lockfile, verified per
                            `ptp-telemetry` [receiver-identity-wire-contract] — fields NOT enumerated
                            here — and decided per [lifecycle-identity-idempotence]'s
                            identity-not-occupancy principle, which the leaf cites rather than
                            restates; the leaf owns only the per-answer branches.
                            A SERVED port that verifies
                            → no-op reporting the existing pid. A SERVED port that does not verify →
                            non-fatal conflict naming telemetry.port, and no second listener on it.
                            An UNSERVED port is not a conflict — it falls through to step 4.
  4. stale lockfile       — the `stale` state per `ptp-telemetry` [lifecycle-identity-idempotence] (§14.3), which
                            already states that it is treated as absent and replaced; cite it, do not
                            restate the rule
  5. .gitignore reconciliation — before the lockfile is created ("whoever creates the file protects
                            it"); the policy itself is `ptp-telemetry` [receiver-write-path]
  6. launch + bind failure — reported, never silently retried; names telemetry.port
  7. lockfile write       — per the substrate field contract, `ptp-telemetry` [start-methodology]
                            (the retained §14.1 stub); fields NOT re-enumerated here.
                            AFTER the launch, because that contract requires process metadata that
                            does not exist until the process does.

## Terminal outcomes
  started | already-listening | refused | start-failed — what to relay for each

## Running it
  a direct reference to skills/ptp-workflow-cache-heal/SKILL.md before the session's first real
  launch (the substrate keeps its own reference for the preamble — §2.1; neither copies the heal),
  then the one `node <plugin>/scripts/ptp-otel-sink.js start --repo <repo root>` line

## Hard rules
  start-scoped only (see §7 below)
```

**The absent-lockfile branch, stated rather than implied.** The seven steps above read against a
lockfile that exists; the cold start is the common case and the monolith states the analogous rule for
`stop` explicitly (*"An absent lockfile is 'unknown', never 'nothing is running'"*), so the leaf states
it for `start` too:

- **No lockfile.** Skip step 2 entirely — a migration conflict is by definition a *recorded* port
  differing from the configured one, and there is no recorded port. Probe the **configured** port. If
  it is **unserved**, there is nothing to verify and nothing to replace: fall straight through to
  step 5 (`.gitignore` reconciliation), step 6 (launch) and step 7 (the first lockfile write). If a
  listener **answers**, do not treat the absent lockfile as "nothing is running": the receiver repairs
  its own lockfile before answering any probe (`ptp-telemetry` [lockfile-self-heal]), so **reload** and
  run step 3's ordinary verification against the reloaded contents — a match is the no-op, a
  non-verifying answer is the served-port conflict. Never launch on an absent lockfile plus a served
  port.
- **Lockfile present.** The seven steps run as written.

This branch adds no rule the substrate does not already carry — the reload obligation and the
"absent is unknown" posture are both `[lockfile-self-heal]`'s — it removes an ambiguity about which of
this action's steps apply when there is nothing recorded.

Ordering rationale, carried over verbatim in substance from the monolith: the migration check precedes
the probe because a port change is exactly when the configured port probes free, so a probe-first order
would find it free and launch a second receiver for one store; the `.gitignore` reconciliation precedes
the lockfile's **creation** because the manual-start-without-`setup` path reaches no other policy
writer, so a lockfile carrying a pid, a launch token, and absolute paths could otherwise land in an
unignored store.

The lockfile write is the **last** step, after the launch, not before it. §14.1 states only one
ordering constraint — *"Before it writes that lockfile, `start` performs the store's managed
`.gitignore` reconciliation"* — and the substrate field contract requires **process metadata that does
not exist until the child process is running** (the leaf states the *dependency*, never the field
list). So the reconciliation's guarantee is preserved exactly as stated (it precedes the
file's creation) while the write itself follows the launch; a bind failure therefore leaves **no**
lockfile behind, which is the correct state for a receiver that never came up.

## 6. Layout of `commands/telemetry-start.md`

Modelled on `commands/telemetry.md`, which is 114 lines of which only ~20 are structural. The new
command is deliberately far shorter:

- frontmatter: `description` (one sentence — brings this store's OTLP receiver up manually,
  idempotent, delegates all methodology to `ptp-telemetry-start`) and `argument-hint` stating it takes
  **no** argument.
- body: two lines saying what it is and that it is a thin wrapper.
- `## Steps`: (1) invoke the `ptp-telemetry-start` skill; (2) STOP when the skill reports its terminal
  outcome.
- `## Hard rules`: takes no argument and no selector; starts nothing else and stops nothing; runs no
  auto-start preamble (it is outside the `ptp-run-at-model` funnel, which is what keeps
  `/ptp:telemetry*` from starting a process as a side effect); no branch guard, no `openspec validate`,
  no git write; **never restate the skill's contract here**.

An unexpected argument is reported as unsupported **without writing anything** — the same posture the
router already applies to an unsupported subcommand.

## 7. The leaf's hard rules (start-scoped only)

None is new policy. `0044_01`'s **LR-1** forbids a leaf from restating a substrate normative
statement, so the list is split in two and the split is load-bearing: the **applied** rules state
only what *this action* does — a verb, which is the leaf's to own — and each names the substrate
anchor whose rule it applies, restating none of it; the **leaf-owned** rules have no substrate
counterpart and are stated outright.

**Applied (cite, never restate) — the rule lives in substrate:**

1. This skill launches nothing when the probe verifies, and launches nothing on a served port that
   does not — per `` `ptp-telemetry` [lifecycle-identity-idempotence] ``, which defines why occupancy
   is not identity and holds the single-listener / single-writer invariant.
2. This skill overwrites no lockfile that verifies a live identity-matching receiver for this store,
   on this port or another — the `live-non-matching` and `migration-conflict` states and their
   meanings are `` `ptp-telemetry` [lifecycle-identity-idempotence] ``'s (§14.3).
3. This skill verifies against the **reloaded** lockfile after **any** probe it performs, never
   against the pre-probe copy — including the migration check's probe of the recorded port, not only
   the configured-port probe. The reload obligation itself is
   `` `ptp-telemetry` [lockfile-self-heal] ``'s; what this rule adds is that *both* of this action's
   probes are covered.
4. This skill stops nothing and requires nothing to be running — the general form is
   `` `ptp-telemetry` [lifecycle-status-read] ``'s hard lifecycle rules (§14.7).

**Leaf-owned (no substrate counterpart) — stated here:**

5. Never retry a bind failure silently; report it and name `telemetry.port`.
6. Refuse non-fatally, naming `telemetry.mode`, when the mode is not `on` — the manual path may not
   bring up a receiver the gate would forbid from writing.
7. Write no Claude Code setting and never invoke `setup`. `start` writes only telemetry-store metadata
   (the managed `.gitignore` lines and its own lockfile), and automating that is not permission to
   automate a settings write.

## 8. What the substrate keeps at each removal point

Deletions never leave a hole a reader can fall into:

| Removed | Replaced by |
|---|---|
| §14.1's action prose | the retained **substrate stub** of §2.2: the heading and number kept, the sentinel flipped to `class=substrate`, the lockfile path + field enumeration kept verbatim, plus a one-line pointer naming `skills/ptp-telemetry-start/SKILL.md` as the performer |
| §14.2's decision procedure | the retained invariant paragraph (one listener per store while the lockfile is intact; one **writer** unconditionally via the port-drift gate), which §14.7 already quotes |
| §14.3's migration paragraph | the third named state in the state list (§3 above) |
| §14.8's start line + action values | the retained CRLF-heal paragraph (§2.1) and stop/status lines, plus a pointer for start |

## 9. Verification approach

There is no unit-test harness — `ptp` is a prompt-only plugin, so the prose *is* the behavior.
Verification is therefore textual and mechanical, and each check is written to **fail first** against
the pre-change tree:

- **Presence:** the two new files exist and the leaf's *Purpose* contains the non-ownership list.
- **Exclusivity:** `rg -n "already-listening|port-migration|start-failed|started_by=auto"` over
  `skills/` and `commands/` shows each *definition* in exactly one file (invocation-edge mentions in
  the router and the preamble are expected and enumerated in the task).
- **No inversion:** `rg -n "ptp-telemetry-start" skills/ptp-telemetry/SKILL.md` — any hit must be an
  invocation-edge mention, and the task states the expected hit set.
- **No loss:** a checklist diff of the leaf's seven steps and four outcomes against §14.1–14.3 and
  §14.8 as they read on `master`.
- **Substrate intact:** the wire contract, §9.1, §14.4, and §14.7 are byte-identical; §15 is
  byte-identical apart from step 5's one-sentence rewording (§4); §14.3 changes only by the state
  promotion; §14.8's CRLF-heal paragraph is still present (§2.1).
- **`0044_01` invariants unbroken:**
  - **Sentinels/registry.** The multiset of `<!-- ptp-telemetry:anchor … id=… -->` ids in
    `skills/ptp-telemetry/SKILL.md` is **unchanged** before and after, and still in bijection with the
    §0 registry table; the **only** sentinel diff in the whole slice is §14.1's `class=leaf owner=start`
    → `class=substrate` with its matching registry row (§2.2).
  - **Frozen numbering.** No section is renumbered and no number vacated: `rg -n "^#{2,3} 14\."`
    still lists 14.1–14.8, and `§14.1` still resolves — which is what keeps both bundled scripts
    unedited.
  - **LR-3 citation form.** Every cross-file citation of the shared skill inside
    `skills/ptp-telemetry-start/SKILL.md` and `commands/telemetry-start.md` uses
    `` `ptp-telemetry` [anchor-id] ``; `rg -n "§[0-9]" skills/ptp-telemetry-start/ commands/telemetry-start.md`
    returns only prose gloss in parentheses, never a bare `§N` standing as the citation.
  - **LR-4.** The leaf opens with a *Substrate dependencies* list naming exactly the anchors it relies
    on, and every anchor it cites in its body appears in that list.
  - **LR-1 / LR-5.** The leaf restates no retained substrate rule, and every `ptp-telemetry-start`
    mention left in the shared skill is a non-normative invocation edge.
- `npx -y openspec validate 0044_04_telemetry-start-leaf --strict`.

## 10. Rollback

Delete `skills/ptp-telemetry-start/` and `commands/telemetry-start.md`, and revert the two modified
files. Nothing persists outside the repo: no config key, no state file, no store format, and no
executable change. A partially-applied state is also safe — until the router arm is rewired,
`/ptp:telemetry start` still resolves through the substrate.

## 11. Assumptions

1. **Confirmed, not assumed.** `0044_01_telemetry-substrate-core` has converged and keeps the
   substrate at `skills/ptp-telemetry/SKILL.md` under the skill name `ptp-telemetry` — it states this
   as a goal and a spec scenario ("The skill keeps its identity"), so no rename is in play.
2. The lockfile **field enumeration** is substrate contract text and this slice never moves it and
   never re-enumerates it. `0044_01` moves **no** prose (it classifies in place), so the enumeration
   is still textually inside §14.1 — a **leaf**-classified region — which is exactly why §2.2 retains
   §14.1 as a *substrate* stub rather than as `0044_01`'s plain redirect stub. Should `0044_01`'s
   applied text have relocated the enumeration to a substrate home of its own, §2.2's fallback
   applies and the stub degrades to the plain form.
3. Citations of the shared skill are by **anchor id** in the `` `ptp-telemetry` [anchor-id] `` form
   (`0044_01` LR-3), with the section number kept only as a parenthetical gloss. Numbering is **not**
   a risk to be hedged against: `0044_01` froze it permanently as a `## Hard rules` bullet and a spec
   SHALL, so neither `0044_09` nor any other slice renumbers — the anchor form is used because LR-3
   requires it for cross-file citations, not because numbers might move.
4. Both entry points coexist; the router arm is not deprecated here.
5. `scripts/ptp-otel-sink.js` and its four `start` action values are unchanged.
