# Brainstorm — 0035_01 epic backlog management

**Change id:** `0035_01_epic-backlog-management`
**Stage:** step 1 of the ptp flow (`/ptp:brainstorm`) — options + tradeoffs only, no OpenSpec artifacts.
**Mode:** autonomous. No clarifying questions were asked; every judgment call is recorded inline as a
numbered assumption in *§9 Assumptions*. *§10* is **not** a restatement of §9 — it carries only the
subset that is still a genuine **planning follow-up** (a decision `/ptp:plan` must confirm, or an
explicitly deferred v2 item). Settled assumptions such as the file location, the schema `version`
field, the no-locking rule, and the omitted `priority` field appear in §9 only.

---

## 1. The request

> "i want to add a backlog capability. to create a file with epics backlog a ptp commandz and skills
> to maintain the backlog, add / edit backlog. every epic has ID, and when adding/ editing backlogs
> the ptp detect dependncies on other epics (and specify in the file). the file should be JSON .
> another ptp command is ptp:backlog-run which run epic after epic using ptp:full. default epic run
> count is 5, but can be overriden by switch rounds:{count}"

Decomposed, the request is five things:

1. **A durable JSON backlog file** of epics — the unit is an *epic* (a whole body of work), not a
   ptp story or change folder.
2. **Every epic carries an id.**
3. **Commands + skills to maintain it** — add and edit entries.
4. **Dependency detection between epics at add/edit time**, with the detected dependencies written
   into the file.
5. **A `/ptp:backlog-run` command** that runs epic after epic through `/ptp:full`, processing 5
   epics by default, overridable with a `rounds:{count}` switch.

Everything below is about *how* to land those five things inside ptp's existing conventions rather
than beside them.

---

## 2. Context — what this repo already establishes

This is the ptp plugin's own repo. Anything proposed here has to look like what is already there.

**Authoring layout (verified):**

| Path | Contents |
|---|---|
| `commands/*.md` | 44 thin slash-command entry points, auto-discovered by the plugin (no manifest command list — see the `plugin-docs` spec) |
| `skills/<skill>/SKILL.md` | 31 skills holding the actual methodology; commands delegate to them |
| `agents/*.md` | 2 workflow subagent definitions (`ptp-apply`, `ptp-review`) |
| `workflows/*.js` | 2 workflow scripts (`ptp-branch-prep`, `ptp-full-apply`) |
| `openspec/specs/<capability>/spec.md` | 23 published capability specs |
| `openspec/changes/<id>/` | active change folders (currently only this one) |
| `openspec/brainstorms/`, `openspec/analysis/` | ptp-only sibling folders already living **inside** `openspec/` |

**Conventions that constrain this design:**

- **Thin command, fat skill.** Every non-trivial command (`commands/full.md`, `commands/brainstorm.md`,
  `commands/prd.md`) is a short entry point that defers to a skill (`ptp-full`, `ptp-run-at-model`,
  `ptp-prd`). Methodology is never restated in two places — the specs literally require enumerations
  to agree (`config` spec: "Every enumeration lists the same parameter set").
- **Single-source-of-truth skills.** `ptp-branch-guard` owns branch safety, `ptp-codex-mode` owns the
  reviewer gate, `ptp-agent-roles` owns role resolution, `ptp-change-selector` owns id/selector
  grammar, `ptp-parallel-fanout` owns fan-out safety. A new concept gets its own owner skill.
- **Per-invocation token pattern.** `model:<model>.<effort>` and `fast:on|off` are owned by
  `skills/ptp-run-at-model/SKILL.md`; `parallel:on|off` is owned by `skills/ptp-parallel-fanout/SKILL.md`
  — i.e. **the skill that owns the concept owns its token**. All three share one grammar contract:
  *two-stage detect-then-validate* (detect a whitespace-delimited candidate on the exact lowercase
  prefix; validate the body case-sensitively; recognized-but-invalid **refuses**, never falls through
  as absent; a non-lowercase prefix is the one documented fall-through; two candidates is invalid,
  never "last one wins"), plus **strip-before-use ordering** (parse and strip in the outer session,
  *before* the command's own argument grammar, *before* branch-name derivation and the branch guard).
  `rounds:{count}` must reuse this, not invent a fourth shape.
- **Layered config with a forgiving reader.** `~/.claude/ptp/config.json` then
  `<repo>/.claude/ptp/config.json`, key-by-key, any missing/unreadable/out-of-range value leaves the
  prior value, never crash. Eleven registered parameters today (`codex.*`, `review.maxIterations`,
  `roles.main`, `telemetry.*`, `parallel.*`) — and the `config` spec obliges *every* enumeration in
  `skills/ptp-config/SKILL.md` and `commands/config.md` to be updated together whenever the registry
  grows. Notably `review.maxIterations` already **defaults to 5**, so a rounds default of 5 is
  idiomatic here.
- **Halt-on-non-convergence.** `ptp-full-apply` runs one story fully before the next and halts the
  *whole run* when a story's apply or review does not converge — "applying the next story on top of
  an unreviewed one compounds risk" — then reports three buckets: `processed`,
  `applied (review pending)`, `never-started`.
- **Change id allocation is folder-derived.** `ptp-change-selector` §4 computes the next epic as
  `max(4-digit prefixes of openspec/changes/* and openspec/changes/archive/*) + 1`. It reads **no
  manifest and no persisted state**. This single fact drives the biggest decision below (§4.1).
- **Write-step commands never commit.** Only the deploy family commits/pushes/merges. `/ptp:full`
  explicitly never archives and never commits.
- **Docs are a spec obligation.** The `plugin-docs` spec requires new commands to appear in the README
  command catalog *and* the Quick-reference card, in the established bold-command + em-dash format,
  and requires the manifests to stay command-free (auto-discovery).

---

## 3. What is actually hard here

Four decisions carry the whole design; the three options in §5 are really three different answers to
them.

1. **Backlog epic id vs. ptp epic number** — do backlog entries reserve real 4-digit ptp epic numbers,
   or live in their own namespace? (§4.1)
2. **Dependency detection authority** — LLM judgment, an explicit user-filled field, or both, and
   which one the run order actually consumes. (§4.2)
3. **Where "next epic" comes from and what a `round` is** — topological order over dependencies, plus
   the `rounds` cap. (§4.3)
4. **What one invocation leaves behind** — five epics of `/ptp:full` output pile onto one branch,
   uncommitted, unarchived. This is the real blast radius, and the request does not address it. (§4.4)

---

## 4. The four hard decisions, examined

### 4.1 Backlog ids must NOT be ptp epic numbers (in v1)

A backlog epic is *future* work: it has no change folder, so `ptp-change-selector` §4 cannot see it.
Two ways to give it an id:

- **Reserve a real epic number at add time** (`0041`). Reads well — the backlog entry and the eventual
  change share one number. But `ptp-change-selector` §4 derives `next = max(existing folders) + 1`
  from the **filesystem only**. A reserved-but-unbuilt `0041` is invisible to it, so an unrelated
  `/ptp:plan` run would hand `0041` to a different change and collide. Fixing that means teaching the
  single most-referenced shared skill in the repo to also read the backlog file — a change to
  `ptp-change-selector` affects *every* ptp command, and would make epic allocation depend on
  persisted state for the first time (its spec calls out "no manifest, no persisted state" as a
  property). Large, hard-to-reverse blast radius for a cosmetic win.
- **Backlog-native ids** (`BK-0001`, monotonically increasing, allocated by scanning the backlog file
  itself). Zero coupling to `ptp-change-selector`. The link back to real work is recorded *after the
  fact*: when `/ptp:backlog-run` runs an epic through `/ptp:full`, `/ptp:full` allocates its own change
  ids via `plan-multiple`, and the backlog entry stores them (`changeEpics: ["0041", "0042"]`). One
  backlog epic can legitimately decompose into several ptp epics — a one-to-one number reservation
  could not have represented that anyway.

  **How those ids are captured** needs stating, since the whole backlog↔change link depends on it and
  nothing in `/ptp:full` pushes ids back to a caller. Two mechanisms, used together: (a) the primary
  source is `/ptp:full`'s own terminal report, which per `ptp-full-apply` enumerates every slice by id
  in its three-bucket outcome table — `/ptp:backlog-run` drives `ptp-full` inline (§4.5), so that
  report is in-session and readable directly; (b) the fallback and cross-check is a **folder diff** —
  snapshot the 4-digit prefixes present under `openspec/changes/` immediately before the epic runs and
  again after, and attribute the new prefixes to that epic.

  The limit of (b) must be stated honestly: forbidding fan-out (§4.5) only rules out *this* run
  minting ids concurrently — it does **not** exclude a **separate session** running `/ptp:plan` or
  `/ptp:full` against the same repo during the window, which would deposit a folder the diff then
  misattributes. So (b) is a **corroborating signal, not an authority**. The resolution rule is
  therefore: (a) wins when available; the diff is used to cross-check it. On disagreement, record the
  ids **(a) reported**, and record the discrepancy as an **attribution warning** naming the unexplained
  prefixes — never silently union them into `changeEpics`, since a union can absorb another session's
  change id and permanently mislink it to this backlog entry. That warning must be **persisted, not
  merely printed**: it goes into a dedicated `attributionWarnings: ["0043"]` field on the entry, in the
  same write that records `changeEpics` and *before* `runBaseline` is cleared. A print-only warning
  would be lost the moment the run ends, and with `runBaseline` gone nothing could reconstruct it — so
  a change this run may genuinely have minted could end up permanently unlinked, contradicting the
  "record every epic's ids, converged or not" rule. `/ptp:backlog` surfaces the field until a user
  dispositions it via `/ptp:backlog-edit` (promote the prefix into `changeEpics` as
  `user-confirmed-reconciliation`, or dismiss it as another session's work). If (a) is unavailable and only the diff
  exists, write it but mark the entry's attribution as unconfirmed in the report.

  **This forces `changeEpics` to be structured, not a bare string array.** A plain `["0041","0042"]`
  cannot express "this id came from the authoritative report" versus "this id was inferred from a
  folder diff and may belong to another session" — and that distinction is precisely what the
  reconciliation rule below depends on. So each element carries its provenance:

  ```jsonc
  "changeEpics": [
    { "id": "0041", "attribution": "terminal-report" },       // authoritative — source (a)
    { "id": "0042", "attribution": "folder-diff-unconfirmed" } // inferred — source (b), needs review
  ]
  ```

  `attribution` is one of `terminal-report` (trusted — from `/ptp:full`'s report),
  `folder-diff-unconfirmed` (provisional — inferred from the diff), or
  `user-confirmed-reconciliation` (**a human vouched for this link** — deliberately defined by *who
  attested*, not by *which incident prompted it*, so it covers both post-crash recovery via `claim`
  and the promotion of an `attributionWarnings` prefix in an ordinary run; a separate value per
  incident type would split one meaning — "a person, not a report, asserts this id belongs here" —
  across two labels that consumers would have to treat identically). The
  validation rule: ids are unique within the array, and `/ptp:backlog` surfaces every entry holding a
  `folder-diff-unconfirmed` id so provisional links are visible rather than silently permanent. An
  unconfirmed id is reclassified as **`user-confirmed-reconciliation`** by an explicit user
  confirmation through `/ptp:backlog-edit` — **never** as `terminal-report`, which is reserved for ids
  that genuinely came from a `/ptp:full` terminal report.

  **The crash window is real and needs a recovery rule.** Between "mark `in-progress` + snapshot" and
  the post-run write-back, a killed session can leave change folders on disk that no backlog entry
  points at — the entry still says `in-progress` and its `changeEpics` is still empty. The v1 answer
  is to make the snapshot **durable rather than in-memory**: the pre-run prefix snapshot is written
  into the entry (e.g. `runBaseline`) in the *same* write that sets `in-progress`, **before**
  `/ptp:full` is invoked. Recovery is then mechanical instead of guesswork — `/ptp:backlog` flags the
  stale `in-progress` entry, and the manual reset of §10 Q4/Q8 first **reconciles**: diff the current
  `openspec/changes/` against the stored `runBaseline` and record any new prefixes into `changeEpics`
  as `folder-diff-unconfirmed` — **except** any prefix already sitting in `attributionWarnings`, which
  is skipped: that id was already judged *not* this epic's on authoritative evidence, and sweeping it
  in here would be exactly the silent union the warning field exists to prevent. Consequently the
  reset gate keys on **both** fields: an ordinary reset is refused while the entry holds any
  `changeEpics` id **or** any undispositioned `attributionWarnings` entry, so a stale entry carrying
  only warnings cannot slip through ungated. Reconciliation is **additive and never downgrades
  provenance** — a
  prefix already recorded as `terminal-report` keeps that attribution rather than being rewritten to
  `folder-diff-unconfirmed`, since the diff finding it again is not evidence against the report that
  produced it. `runBaseline` is cleared whenever the run **resolves in-session** — on a
  `done` *and* on a `blocked` halt alike (§7). The justification is **not** that a report always
  exists (§7 explicitly treats an **empty or absent** report as not-converged → `blocked`): it is that
  the final in-session write has already **captured whatever evidence there was** — the terminal
  report when present, otherwise the provisional folder-diff result recorded as
  `folder-diff-unconfirmed` — so the baseline has no remaining job. Only a **killed** session leaves it
  set, which is exactly what makes a lingering `runBaseline` the marker of a crashed run rather than of
  a failed one.

  **Reconciliation is a gate, not a formality.** Recording the unconfirmed ids is not by itself
  enough — resetting to `pending` immediately afterwards would still re-run an epic whose change
  folders already exist. So `/ptp:backlog-edit` **refuses an ordinary reset of a stale `in-progress`
  entry while it holds ANY `changeEpics` id, whatever the attribution**, and requires the user to pick
  one disposition explicitly. The gate is deliberately keyed on *"ids exist"* rather than on
  *"unconfirmed ids exist"*, because the hazard is "change folders already exist for this epic" — and a
  `terminal-report` id proves that just as well as an unconfirmed one. The case that makes the wider
  gate necessary: §7 writes `changeEpics` **before** the status write, so a session killed in that
  window leaves an `in-progress` entry carrying only authoritative `terminal-report` ids and no
  unconfirmed id at all; an unconfirmed-only gate would wave that entry straight through to `pending`
  and silently re-run work that already landed. The dispositions:

  | Choice | Meaning | Result |
  |---|---|---|
  | **claim** | the recovered folders are this epic's real work | **recovered (`folder-diff-unconfirmed`) ids** → `user-confirmed-reconciliation`; ids already carrying `terminal-report` keep it (never downgraded, never relabelled — a human vouching for the *recovered* ids says nothing about the authoritative ones); status → `blocked` |
  | **disown** | the *recovered* folders belong to another session, not this epic | **only `folder-diff-unconfirmed` ids** are dropped from `changeEpics`; `terminal-report` ids are **retained** — disowning an inferred link cannot un-say a `/ptp:full` report that named the id (dropping those would destroy the one authoritative backlog↔change link the schema exists to hold). Status → `pending`. **Whether `disown` is offered at all is decided solely by the availability table below**, not by this row — it is withheld whenever the entry holds any *confirmed* id, which is stricter than "the entry holds no unconfirmed ids to act on" and governs the mixed case (confirmed **and** provisional ids present) where the two readings would otherwise diverge |
  | **rerun anyway** | deliberately redo the work, duplicates accepted | recovered ids retained as `folder-diff-unconfirmed` (and `terminal-report` ids retained unchanged — no id is relabelled), status → `pending`, duplication acknowledged in the report |

  Only `disown` and `rerun anyway` return the entry to `pending`, and both are explicit acts — so a
  duplicate run can still happen, but never *silently*.

  **Every disposition also clears `runBaseline` in the same write.** This is not a detail: the
  baseline's whole job is to make a crashed run reconcilable, and the disposition edit *is* the
  reconciliation — once it has run, the baseline has been consumed and has no remaining purpose. Left
  set, it would keep the entry looking like a crashed run forever: `/ptp:backlog` would go on flagging
  a `pending`/`blocked` entry that has already been dispositioned, and the §5 `cancelled` gate (which
  keys on "`in-progress` with a lingering `runBaseline`") would re-gate an entry whose attempt was
  settled. Worse, a later `/ptp:backlog-run` taking the entry writes a **fresh** baseline over the
  stale one, so the stale value is not merely noise — it is silently destroyed evidence. Clearing it
  as part of the disposition keeps the invariant exact: **a lingering `runBaseline` means an
  un-reconciled crashed run, and nothing else.**

  **Which dispositions are actually offered is conditional, not a fixed set of three.** This is the
  canonical availability rule; §9 assumption 26 and §10 Q4 defer to it rather than restating a count.
  Call an id **confirmed** when its attribution is `terminal-report` or `user-confirmed-reconciliation`,
  and **provisional** when it is `folder-diff-unconfirmed`:

  | Entry holds | Gate | Dispositions offered |
  |---|---|---|
  | no `changeEpics` ids and no `attributionWarnings` | none | ordinary reset — nothing to reconcile |
  | `attributionWarnings` only (no `changeEpics` ids) | gated | **promote** each warned prefix → `changeEpics` as `user-confirmed-reconciliation`, status → `blocked`; or **dismiss** it as another session's work, status → `pending`. The id-level dispositions do not apply — there is no id to claim, disown, or re-run against |
  | provisional ids only | gated | **claim**, **disown**, **rerun anyway** |
  | any **confirmed** id (alone or alongside provisional ones) | gated | **claim**, **rerun anyway** — **`disown` is withheld** |

  `disown` is withheld the moment a confirmed link exists because it is the one disposition that
  returns the entry to `pending` while asserting *nothing was done here* — and a `terminal-report` id
  is direct evidence that something was. Dropping only the provisional ids and resetting would leave a
  confirmed link proving prior work while the entry re-enters the ready set unacknowledged: a silent
  duplicate run, which is precisely what this gate exists to prevent. The user who wants to re-run
  anyway can, via **rerun anyway**, which carries the duplication acknowledgement explicitly.
  `attributionWarnings`, when present, are dispositioned in the same edit in every gated row.

  The **warnings-only** row is not a dead case: §7's WRITE 1 persists `attributionWarnings` while the
  status is still `in-progress`, and a `/ptp:full` report can be **present yet name no change ids**
  (a run that stopped before minting any) while the folder diff still finds a prefix — that prefix is
  unexplained by an authoritative report, so it lands in `attributionWarnings` with `changeEpics`
  still empty. A crash in that window leaves exactly this shape. It needs its own row because the
  id-keyed dispositions have nothing to operate on, yet an ordinary reset must still be refused: an
  undispositioned warning is an unexamined "did this epic mint that folder?" question, and waving it
  through would re-run the epic with that question unanswered.

  **Recovery can never produce `done` in v1 — deliberately, and this is the interesting constraint.**
  The obvious fourth choice ("accept: it finished") is **absent** because it cannot be justified. §7
  defines `done` as "every slice landed in `processed`", and `processed` means applied **and**
  code-review-converged. A crashed run has no in-session terminal report, and — checked against
  `ptp-review-loop` — there is **no durable artifact that could substitute**: the loop writes
  review-convergence markers under `reviews/` for `kind ∈ {brainstorm, artifact, prd}` but writes
  **none at all for `kind = code`**. So code-review convergence leaves no on-disk trace, and no
  inspection of the recovered folders can prove it after the fact. Rather than invent an evidence
  rule that cannot be satisfied, v1 **forbids `done` as a recovery outcome outright**. Stated
  precisely, since "recovery always lands on `blocked`" would contradict the disposition table below:
  the only disposition that *keeps* the recovered work is **claim**, and it lands on **`blocked`** —
  the user re-runs the epic explicitly (cheap, one command) instead of the runner silently marking
  work complete on a human's say-so. The other two dispositions land on **`pending`** precisely
  because they *discard* the claim that this epic's work is finished (`disown`: the folders were never
  this epic's; `rerun anyway`: redo it regardless). No recovery path reaches `done`. A wrongly-`done` epic would unblock its dependents (§4.3) and let the next epic
  build on unreviewed code — the exact hazard §7 halts on. A durable code-review marker would make an
  evidence-based `accept` possible later; that is a real v2 seam, not a v1 gap.

  **A third `attribution` value follows from this.** `terminal-report` must keep meaning *"came from
  `/ptp:full`'s terminal report"* — reusing it for reconciled ids would make provenance lie about
  exactly the case where provenance matters most. So the enum is three-valued:
  `terminal-report` (authoritative, from the report), `folder-diff-unconfirmed` (provisional,
  inferred), and `user-confirmed-reconciliation` (a human vouched for the link — after a crash via
  `claim`, or by promoting an `attributionWarnings` prefix in an ordinary run).
  `/ptp:backlog` distinguishes all three.

**Verdict: backlog-native ids.** The one-to-many reality between a backlog epic and the change ids
`/ptp:full` mints settles it independently of the collision risk. Backlog ids are also deliberately
**not** added to the `ptp-change-selector` selector grammar — `epic:`/`story:` address change folders,
and overloading them would make `epic:BK-0001` mean something different from `epic:0041`.

### 4.2 Dependency detection: both, with a deterministic consumer

Three shapes were considered:

- **Explicit only** (`dependsOn` typed by the user). Deterministic and auditable, but the request
  explicitly asks ptp to *detect* dependencies, and a user adding epic #14 cannot be expected to
  remember all thirteen predecessors.
- **LLM only** (re-inferred at read time). Satisfies the request but makes run order
  **non-deterministic** — two `/ptp:backlog-run` invocations over an unchanged file could order epics
  differently. Unacceptable for something that then writes code.
- **Both, with detection as a writer and never as a reader** (recommended). Detection runs *at
  add/edit time only*; whatever it concludes is **materialized into the JSON file**. Ordering later
  reads only the materialized field. So the run is a pure function of the file, and the file is
  human-auditable and hand-editable — which is exactly what "specify in the file" in the request asks
  for.

Supporting fields that make "both" safe:

| Field | Role |
|---|---|
| `dependsOn: ["BK-0002"]` | the **single authoritative edge set** ordering consumes; entries may originate from the user or from an accepted detection — ordering does not care which |
| `dependencyEvidence: { "BK-0002": "shares the telemetry CSV writer" }` | one-line rationale per detected edge, so a reader can audit *why* |
| `dependencyRejected: ["BK-0005"]` | edges the user removed; **detection must never re-add these** — without this, every re-edit resurrects a rejected edge and the user can never win |

**Merge semantics on re-detection** need stating, because `/ptp:backlog-edit` re-runs detection over an
entry that already has edges, and "what happens to the edges already there" is otherwise a decision
`/ptp:plan` would have to invent. The rule is **additive-only, never subtractive**:

- Detection may **add** an edge that is absent from both `dependsOn` and `dependencyRejected`.
- Detection may **never remove** an edge from `dependsOn`, and never rewrites one it added earlier —
  once materialized, an edge is the file's, not the detector's. Removal is **only** ever a user act
  (an explicit `/ptp:backlog-edit`), which moves the edge into `dependencyRejected`.
- `dependencyEvidence` therefore doubles as **provenance**: an edge with an evidence entry was
  detected, one without was user-entered. Ordering ignores the distinction (§4.2 above) — it exists
  purely so a reader can audit, and so detection can tell "I added this before" from "the user did".
  For that to stay **true rather than merely intended**, the evidence map has an explicit lifecycle:
  removing an edge **deletes that edge's `dependencyEvidence` entry in the same write** (a dangling
  rationale for an edge that no longer exists is stale by construction), and a user **re-adding** the
  edge leaves the evidence **absent** — the edge is user-entered *now*, whatever its history, and
  resurrecting the old rationale would make the file claim the detector created an edge the user did.
  Evidence reappears only if a later detection pass independently re-adds the edge with fresh
  rationale.
- Consequence worth accepting explicitly: an edge detected on flawed reasoning persists until a human
  removes it. That is the correct bias — a stale extra edge only over-serializes the run, whereas a
  detector empowered to delete edges could silently un-order genuinely dependent work.

**Re-accepting a rejected edge.** `dependencyRejected` suppresses *detection*, never the *user*. If the
user later explicitly re-adds a rejected edge via `/ptp:backlog-edit`, the edit **succeeds** and
**removes that id from `dependencyRejected`** as part of the same write. The governing invariant, which
the schema validation of §5 enforces: **an id may never appear in both `dependsOn` and
`dependencyRejected` on the same entry** — a file hand-edited into that state is a validation error
reported like any other (unknown id, self-edge, cycle), and `/ptp:backlog-run` STOPs on it rather than
guessing which field wins. Without this, a rejection would linger latently and silently re-suppress an
edge the user had since changed their mind about.

**Reverse-edge detection is MANDATORY in v1, not optional.** The permissive wording used further down
this section ("Detection is allowed to write that edge onto Y") is too weak on its own: if a run may or
may not evaluate reverse edges, the *scope* of what gets considered varies
between otherwise identical operations, which is an avoidable source of drift. So: every
`/ptp:backlog-add` and `/ptp:backlog-edit`
**must** evaluate candidate edges in **both** directions — edges from the edited entry to others, and
edges from others to the edited entry — and materialize every accepted one, subject to the
`dependencyRejected` check of the target entry and the cycle refusal. "Allowed" in that later paragraph
governs only *whether writing to another entry is permissible at all* (it is), not *whether the
analysis runs* (it always does). The reporting obligation is unchanged: name every entry modified.

**What determinism does and does not mean here** — worth being precise, because it is easy to
overclaim. Detection is LLM judgment, so it is **not** reproducible: the same add operation run twice
may legitimately propose different edges. That is exactly *why* §4.2 makes detection a **writer and
never a reader**. The guarantee this design actually offers is the narrower and more useful one:
**given a saved file, ready-set computation and run ordering are fully deterministic** (§4.3), because
they read only materialized fields. Mandating bidirectional analysis does not buy reproducibility; it
buys a **fixed, auditable scope** — every add/edit considers the same candidate space, so a missing
edge reflects a judgment call rather than an operation that simply never looked. The
human-auditable file, not the detector, is the stable artifact.

Detection scope: other backlog entries' titles/descriptions, plus `openspec list --specs` and active
change folders for grounding. Refusal rules, all non-silent: an edge to an unknown id, a
self-dependency, and any edge that would introduce a **cycle** are refused with a report rather than
written. The cycle check is **evaluated over the complete candidate edge set at once, not edge by
edge** — mandatory bidirectional detection (above) can propose several edges in one operation, and two
edges that are each individually acyclic (`X → Y` and `Y → X`) form a cycle together. So detection
assembles every edge it intends to write, tests the *resulting* graph, and — if that graph is cyclic —
**refuses the whole mutation atomically**, naming the candidate cycle, rather than writing the subset
that happened to be validated first. Partial application is what would make the outcome depend on
evaluation order. A file hand-edited into a cycle is caught later by `/ptp:backlog-run`, which STOPs and prints
the cycle instead of guessing an order.

Reverse edges are the subtle case: adding epic X may mean an *existing* epic Y now depends on X.
Detection is allowed to write that edge onto Y, but must **name every entry it modified** in its
report — silently editing a record the user did not ask about is the failure mode to avoid.

A reverse-edge write must also **honour the rejection list of the entry it writes to** — i.e. writing
`X` onto `Y.dependsOn` is refused when `X ∈ Y.dependencyRejected`. This is worth stating rather than
inferring, because it is the precise case the field exists to prevent: the user removes the `Y → X`
edge while editing Y, and then a *later, unrelated* add/edit of X resurrects it from the other side.
The rule is "`dependencyRejected` is consulted on the entry being written to, whichever entry the
invocation nominally targets", so rejection survives edits made from either end of the edge.

**A reverse-edge write is also refused when the entry it would write to is `done` or `in-progress`.**
This is the status-aware half of the same rule and it matters as much as the rejection check: an edge
only means anything *before* the target runs. Writing `X` onto a `done` entry's `dependsOn` asserts an
ordering that has already been violated — the work shipped without `X` — and the runner has no
mechanism to act on it (§4.3 admits only `pending` entries into the ready set, so the edge is
unenforceable by construction and merely makes the file describe a sequence that never happened).
Writing onto an `in-progress` entry is worse: that epic is executing *right now*, so a new prerequisite
cannot be honoured and the entry is mid-write by the runner. So detection restricts its automatic
writes — in **both** directions — to targets that are `pending`, `blocked`, or `cancelled`, and
**reports every candidate edge it refused on this ground**, naming the target and its status, so a real
dependency noticed too late is surfaced to the user rather than silently dropped. The user may still
record it deliberately through an explicit `/ptp:backlog-edit`, which is a status-aware human act (and
one that, on a `done` target, is documenting history rather than scheduling work). The forward
direction is unaffected in practice: the entry being added or edited is the invocation's own target,
and a `done` entry is not being added.

### 4.3 Ordering and `rounds`

- **Ready set** = entries with `status: pending` whose every `dependsOn` target is **satisfied**. A
  target is satisfied when its status is `done` **or** `cancelled` — a cancelled epic is a decision
  that the work will not happen, not an obstacle, so treating it as unsatisfied would strand every
  dependent permanently (the zero-ready STOP below would then fire on every future invocation with no
  action the user could take short of hand-editing edges). A `blocked` or `in-progress` target is
  **not** satisfied: `blocked` means a real failure the user must resolve (per assumption 5,
  dependents of a failed epic never run), and `in-progress` means unfinished. This distinction is
  called out because the status vocabulary of §5 is wider than a naive "must be `done`" rule assumes.
- **Order** = topological over `dependsOn`, tie-broken deterministically by backlog id ascending
  (mirroring ptp's existing `(epic, story)` ascending rule — determinism is the point, and a
  `priority` field is deliberately omitted as YAGNI; the file's ids already give a stable order).
- **The ready set is recomputed after every epic completes**, not computed once per invocation. This
  is load-bearing and easy to get wrong: on a fresh backlog holding the chain
  `BK-0001 ← BK-0002 ← BK-0003`, nothing is `done`, so a one-shot ready set contains only `BK-0001`
  and a `rounds:5` invocation would process exactly **one** epic and stop — defeating "run epic after
  epic". Recomputing after each epic lets `BK-0001` reaching `done` promote `BK-0002` into the ready
  set within the same invocation, so a linear chain consumes rounds as intended. Determinism is
  preserved because each recomputation is still a pure function of the on-disk file (§4.2: ordering
  reads only materialized fields), and the epic that just finished wrote its own status before the
  recomputation.
- **`rounds:{count}`** — one round = one backlog epic run through `/ptp:full`. Default 5. Grammar and
  refusal contract reuse `ptp-run-at-model`'s two-stage detect-then-validate verbatim, with the body
  validated as a positive integer ≥ 1 (`rounds:0`, `rounds:-1`, `rounds:5.5`, `rounds:abc`, `rounds:`
  are recognized-but-invalid → refuse; `Rounds:3` is not a candidate and falls through as absent;
  two candidates → invalid). The token is stripped in the outer session before the branch guard.
  Ownership follows the `parallel:` precedent: the new `ptp-backlog-run` skill owns the token, and
  references `ptp-run-at-model` for the shared shape rather than restating it.
- **Under-supply and starvation are distinct terminal states**: fewer ready epics than `rounds` → run
  what is ready and say so; **zero** ready epics while `pending` entries exist → STOP naming the
  unmet dependencies (or the cycle), because that is never a silent no-op. This rule is
  evaluated at **every** recomputation, not only at run start — a mid-run empty ready set with
  `pending` entries remaining gets the same STOP, while an empty ready set with
  nothing `pending` left is clean exhaustion.
- **Starvation has two causes and the STOP must distinguish them**, because the user action differs
  and calling both a "defect" would misdescribe the common one:
  - **Blocked-predecessor starvation** (the expected case) — every remaining `pending` entry
    transitively depends on a `blocked` or `in-progress` target. This is not a malformed file: it is
    the designed consequence of §4.3's rule that `blocked` never satisfies an edge, i.e. the halt of
    a *previous* invocation still standing. The STOP names the blocking entries and points at the
    manual `/ptp:backlog-edit` reset of assumption 20 / §10 Q8.
  - **Structural starvation** (the genuine defect) — a cycle, or edges that cannot resolve for any
    status assignment. The STOP names the cycle or the offending edges and points at
    `/ptp:backlog-edit` to repair the graph.

  Both are a STOP with a non-zero-information report; only the second is a file defect. The
  classification is mechanical (does a `blocked`/`in-progress` target appear on every remaining
  `pending` entry's unmet-edge set, or is the residual graph cyclic?), not a judgment call.

### 4.4 What one invocation leaves behind — the real blast radius

`/ptp:full` plans and applies but **never archives and never commits**. Five of them back-to-back
leaves five epics of uncommitted, unarchived work on one branch. That contradicts ptp's
one-change-per-branch model and produces an unreviewable branch. Three answers:

- **(i) Stay dumb** — run all N on the current branch. Simple, honest, but the pile-up is real.
- **(ii) Ship between epics** — call the existing `/ptp:archive-and-deploy` after each epic. It
  already archives through the gates, refuses on `master`/`main`, and never self-approves a PR. This
  is the *right* long-term shape, but it turns backlog-run into a **committing, merging, deploying**
  command — a categorically larger blast radius than anything the request asked for.
- **(iii) Cut a branch per epic** — actively dangerous as things stand: `ptp-branch-prep` **stashes**
  the working tree and switches to the base branch, which would strand the previous epic's
  uncommitted work in a stash.

**Verdict for v1: (i), stated loudly.** One branch guard at the start of the run; every epic runs on
that one feature branch; the pre-run plan announces exactly how many epics will land there; the
command never commits, archives, or deploys. **(ii) is named in the design as the intended v2 seam**
so the v1 contract is written to accommodate an inter-epic hook rather than preclude one. **(iii) is
recorded as explicitly rejected** so a later reader does not rediscover the stash hazard the hard way.

### 4.5 Three constraints that are easy to get wrong

- **Nesting.** `ptp-run-at-model` allows exactly one level of Agent nesting, and `/ptp:full` already
  spawns subagents and launches the `ptp-full-apply` workflow. `/ptp:backlog-run` must therefore drive
  the `ptp-full` skill **inline from the outer session**, one epic at a time — wrapping each epic in
  its own subagent would nest a level too deep.
- **`/ptp:backlog-run` is therefore itself an UNWRAPPED command** — it is **not** wrapped in a
  `ptp-run-at-model` main-run subagent the way most ptp write commands are. This is the other half of
  the nesting constraint and is easy to miss: `ptp-run-at-model`'s own *Nesting caveat* states that a
  command "whose work itself spawns a subagent or a Workflow cannot be naively wrapped — the inner
  spawn would be a second nesting level, which throws". `/ptp:full` does **both** (subagents *and* the
  `ptp-full-apply` Workflow, which per the same skill "neither a subagent nor a shelled-out Codex can
  launch"). So if `/ptp:backlog-run` were wrapped, "the outer session" in the bullet above would
  already *be* the wrapping subagent and the first epic's Workflow launch would throw — i.e. the
  recommended option would not run at all. This mirrors the escape hatch `ptp-run-at-model` names —
  "the command must be wrapped at a boundary that keeps the nested spawn in the outer session".

  **The exact execution contract, stated once so `/ptp:plan` does not have to infer it:**

  1. `/ptp:backlog-run` runs **entirely in the real outer session** and **consumes zero nesting
     levels**. It performs the `rounds:` parse, the branch guard, the file IO, and the ready-set loop
     itself. It **must not** wrap itself — or any individual epic — in a `ptp-run-at-model` main run.
  2. For each epic it invokes the **`ptp-full` skill inline** (the skill, driven in-session — not a
     nested agent that "runs the `/ptp:full` command").
  3. `ptp-full` then does its **own** internal per-slice spawning exactly as it does today, unchanged:
     its per-slice `ptp-run-at-model` subagents and its `ptp-full-apply` Workflow launch are the
     **one permitted nesting level**, and they are reached from the outer session because of (1).
     "Per-slice wrapping" means *this* — `ptp-full`'s existing internal behaviour — and **not** a
     second wrapper that `/ptp:backlog-run` adds around `/ptp:full`.
  4. Consequently `/ptp:backlog-run` takes **no `model:` / `fast:` token of its own** in v1; model and
     effort selection stays where it already lives, inside each `ptp-full` run. Adding a runner-level
     `model:` token would mean wrapping the runner, which (1) forbids.
- **No fan-out.** `ptp-parallel-fanout`'s first safety condition is provably disjoint write sets.
  Backlog epics write shared source, and they have dependencies on each other. Parallel execution is
  **forbidden** here and should be stated as such, not left to inference.

---

## 5. Options

### Option A — Two skills, four thin commands *(recommended)*

**What it changes**

- `openspec/backlog.json` — the backlog, versioned with the repo, created on demand.
  Shape: `{ "version": 1, "epics": [ { id, title, description, status, dependsOn,
  dependencyEvidence, dependencyRejected, changeEpics, attributionWarnings, runBaseline, createdAt,
  updatedAt, notes } ] }`.
  Statuses: `pending`, `in-progress`, `done`, `blocked`, `cancelled`. The full transition table
  (an arrow chain is too weak — the recovery and user-edit transitions are load-bearing):

  | From → To | Trigger | Who |
  |---|---|---|
  | `pending` → `in-progress` | the runner takes the epic (writes `runBaseline` in the same write) | `/ptp:backlog-run` |
  | `in-progress` → `done` | every slice landed in `processed` (§7) | `/ptp:backlog-run` |
  | `in-progress` → `blocked` | `/ptp:full` did not converge; the run halts | `/ptp:backlog-run` |
  | `in-progress` → `blocked` \| `pending` | **recovery only** — a stale entry from a killed session, via the §4.1 reconciliation gate (claim → `blocked`; disown / rerun-anyway → `pending`). Never `done`: nothing on disk can prove code-review convergence after a crash | `/ptp:backlog-edit` |
  | `blocked` → `pending` | explicit user reset; never automatic (§10 Q8). Gated on the prior attempt's unconverged slices — see the note below the table | `/ptp:backlog-edit` |
  | any → `cancelled` | user abandons the epic. From `blocked` or a stale `in-progress` this carries the **same** gate as `blocked` → `pending` — see the note below the table | `/ptp:backlog-edit` |
  | `cancelled` → `pending` | explicit user revival only — **never** automatic, and note `cancelled` *satisfies* dependents' edges (§4.3) | `/ptp:backlog-edit` |

  The runner only ever performs the three `/ptp:backlog-run` rows; every other transition is a
  deliberate user act.

  **Two of those user acts need a guard, because a status edit alone can defeat an invariant the
  runner enforces:**

  - **`blocked` → `pending` does not erase the halted attempt.** The halt left real change folders
    whose slices sat in `applied (review pending)` — unreviewed applied code. A bare reset would let
    a *later* attempt reach `done` (its own slices all `processed`) while those earlier unreviewed
    slices still sit on the branch, and `done` unblocks dependents (§4.3) — exactly the "next epic
    builds on unreviewed code" hazard §7 halts on. So: the reset **retains** the prior attempt's
    `changeEpics` (never clears them), requires the user to confirm the prior attempt's unconverged
    slices have been resolved (their review finished via `/ptp:review-full`, or the folders
    abandoned). The confirmation is a **report-time acknowledgement, not persisted state** — v1 adds
    no "prior attempt resolved" field. Stated without overclaiming: v1 persists **no attempt id, no
    attempt boundary, and no per-attempt grouping** — once `runBaseline` is cleared nothing in the file
    says which attempt minted which id. What is durable is only the **retained ids themselves**, which
    `/ptp:backlog` lists in full (never pruning on reset), so the *folders* stay linked and visible even
    though "which attempt" is not recoverable. A resolution flag would be a second piece of state the
    runner cannot verify (the same reason recovery can never yield `done` — no durable code-review
    marker exists), and attempt grouping is a v2 seam. A later `done`
    therefore attests only to the attempt that produced it, and the report names any carried-over
    ids so the attestation is never mistaken for a clean slate.
  - **`any` → `cancelled` is gated the same way, from `blocked` or a stale `in-progress`.** This is
    the escape hatch that would otherwise defeat the rule above: because `cancelled` **satisfies**
    dependents' edges (§4.3) while `blocked` does not, cancelling a failed epic **unblocks every
    dependent in one step** — the same hazard the `blocked` → `pending` guard exists to prevent,
    reached by a shorter path. So cancelling an entry that is `blocked`, or `in-progress` with a
    lingering `runBaseline`, requires the identical acknowledgement of the unresolved applied-but-
    unreviewed slices, and the retained `changeEpics` / `attributionWarnings` survive the
    cancellation unchanged. Cancelling a `pending` entry (no attempt, nothing applied) is
    unconditional, as before.

    **Cancelling a stale `in-progress` entry is a recovery disposition and carries its full weight**,
    not just the acknowledgement above: it runs the §4.1 reconciliation first (diff `runBaseline`,
    record recovered prefixes, disposition them per the availability table) and **clears
    `runBaseline` in the same write**. Cancellation is a *terminal* status, so leaving the baseline
    set would strand the entry as a permanent phantom "un-reconciled crashed run" that no later
    runner write can ever clear — `cancelled` entries are never taken by `/ptp:backlog-run`, which is
    the only other writer of that field. That would break the §4.1 invariant outright, since a
    lingering `runBaseline` must mean an un-reconciled crashed run **and nothing else**. Cancelling a
    `blocked` entry needs no such step: `blocked` is only ever written by the runner's WRITE 2, which
    already cleared the baseline.
  - **`cancelled` → `pending` can invert the dependency order.** Because `cancelled` **satisfies**
    dependents' edges (§4.3), dependents may already have run to `done` while this epic was
    cancelled. Reviving it would then schedule a prerequisite *after* the work that depended on it.
    So revival is **refused** while any entry that lists this id in `dependsOn` is `in-progress` or
    `done`, and the refusal names those dependents. There are exactly **two** ways past it, and no
    third:

    1. **Drop the stale edge** — the user removes this id from the dependent's `dependsOn` via
       `/ptp:backlog-edit`, which lands it in that dependent's `dependencyRejected` (§4.2) and also
       stops detection resurrecting it. The refusal then no longer applies, because the dependency
       no longer exists.
    2. **Accept the inversion explicitly** — a single `/ptp:backlog-edit` that revives the entry
       *and* carries the acknowledgement in the same write, recording in the revived entry's `notes`
       which already-`in-progress`/`done` dependents were built before their prerequisite. Nothing
       else bypasses the refusal: there is no flag, no force switch, and no silent path — the written
       acknowledgement **is** the bypass, and it is durable so a later reader can see the ordering
       was violated deliberately.

    Revival is unconditional only when every dependent is still `pending`, `blocked`, or `cancelled`.
- `skills/ptp-backlog/SKILL.md` — **owns** the file location, the schema and its version, the
  read-modify-write-whole-file IO protocol, id allocation, validation (unknown id, self-edge, cycle,
  duplicate id, unparseable file, and an id appearing in **both** `dependsOn` and
  `dependencyRejected` on the same entry — the §4.2 invariant, listed here because §4.2 delegates its
  enforcement to this validator), and the dependency-detection contract of §4.2.
- `skills/ptp-backlog-run/SKILL.md` — **owns** the `rounds:` token, the ready-set + topological
  ordering rule, the per-epic `ptp-full` invocation, the halt gate, the status write-back, and the
  terminal report.
- `commands/backlog.md` — read-only view: entries, statuses, the computed ready set, and any
  validation problems (cycle, dangling edge). Accepts no selector.
- `commands/backlog-add.md` — free-text in, one entry out, detection run, autonomous (no
  clarifying-question loop, mirroring `/ptp:brainstorm`'s autonomous contract).
- `commands/backlog-edit.md` — targets one backlog id, applies the edit, re-runs detection under the
  §4.2 rejection rules.
- `commands/backlog-run.md` — the runner.
- README: catalog entries + Quick-reference lines + a `rounds:{count}` bullet in
  **Per-invocation switches** (a `plugin-docs` spec obligation, not optional polish).

**Risk / blast radius.** Low for the maintenance half — new files only; nothing existing changes
behavior. Medium for `backlog-run`, which is a **write** command that drives `/ptp:full` repeatedly:
the risk is not in the backlog file but in what `/ptp:full` does to the working tree. Crucially,
`ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, and `ptp-codex-mode` are all
**referenced and unmodified**.

**Effort.** Largest of the three: 2 skills + 4 commands + README + two new capability specs
(`backlog`, `backlog-run`) + a `plugin-docs` delta. Naturally decomposes into three plannable
slices — (1) file + schema + `ptp-backlog` skill + view command, (2) add/edit + detection,
(3) `backlog-run` + `rounds:` + docs — with slice 3 depending on slice 1.

**Reversibility.** High. Delete the four command files (auto-discovery means no manifest to unwind),
delete two skill folders, delete the JSON. No existing command's behavior was altered, so nothing
regresses on removal.

**Interaction with existing specs.** Additive. New `backlog` + `backlog-run` capabilities; a
`plugin-docs` delta for the README obligations; explicit non-interaction statements for
`change-selector` (backlog ids are outside the selector grammar) and `parallel-fanout` (fan-out
forbidden). No `config` spec churn in v1 — see §10 Q3.

### Option B — One `/ptp:backlog <subcommand>` command

**What it changes.** A single `commands/backlog.md` dispatching `add | edit | list | run`, backed by
one `ptp-backlog` skill. Same JSON file, same detection, same ordering.

**Risk.** Higher than it looks. One command whose subcommands span read-only listing *and* running
`/ptp:full` five times gives the user a single surface with wildly different blast radii — the
opposite of how ptp separates `/ptp:review` (read-only) from `/ptp:review-fix` (writes), or
`/ptp:full-plan` (read-only) from `/ptp:full-apply` (writes). It also invents a subcommand grammar
that exists nowhere else except `/ptp:telemetry` (whose subcommands are all read-or-local, no code
execution).

**Effort.** ~30% less than A: 1 command + 1 skill, one README entry.

**Reversibility.** High (delete two files) — but *migrating* to A later means re-teaching users the
command surface, which is the least reversible thing in the plugin.

**Interaction.** Same as A, minus the multi-command README/catalog work.

### Option C — Schema + runner only; the file is hand-edited

**What it changes.** `openspec/backlog.json` plus a documented JSON Schema, and a single
`/ptp:backlog-run` command with `rounds:{count}`. No add/edit commands; the user edits the JSON by
hand (or asks Claude to, without a ptp command). Dependencies are whatever the user typed in
`dependsOn` — **no detection**.

**Risk.** Lowest — one new command, one new file, nothing else moves.

**Effort.** Smallest by a wide margin: 1 command + 1 skill, no detection logic.

**Reversibility.** Highest.

**Interaction.** Minimal. But it **does not satisfy the request**: "when adding/editing backlogs the
ptp detect dependencies on other epics" is dropped entirely, and hand-maintained `dependsOn` in a
growing backlog decays exactly where it matters most — the ordering that then drives `/ptp:full`.
Listed as the honest floor and as a fallback if scope must shrink, not as a contender.

---

## 6. Recommendation — **Option A**

**Why.**

1. **It answers the request in full, and does so idiomatically.** Precisely: **A and B both** satisfy
   all five parts of the request (same file, same detection, same ordering) — only **C** fails it, by
   dropping detection entirely. So the choice between A and B is *not* about coverage; it is that B
   pays for identical behaviour with a subcommand surface unlike anything else in the plugin (see
   reason 3 and §5 Option B).
2. **It matches the repo's own shape.** Thin commands + owner skills + a per-invocation token owned by
   the skill that owns the concept is precisely how `parallel:on|off`/`ptp-parallel-fanout` and
   `fast:`/`model:`/`ptp-run-at-model` are already built. A reviewer of this plugin will find nothing
   novel to argue about structurally, which keeps review focused on the genuinely new decisions
   (§4.1–§4.4).
3. **It keeps the dangerous half separable.** `/ptp:backlog` / `-add` / `-edit` touch one JSON file and
   nothing else; only `/ptp:backlog-run` is a write command with real reach. Splitting them means the
   maintenance half can land, be used, and be reviewed before the runner exists — the natural slice
   boundary that `/ptp:plan-multiple` will want anyway.
4. **It leaves the shared skills untouched.** Backlog-native ids (§4.1) mean `ptp-change-selector`
   needs no edit; inline invocation (§4.5) means `ptp-run-at-model` needs no edit; a
   fan-out-forbidden statement means `ptp-parallel-fanout` needs no edit. In a repo where those three
   skills are referenced by nearly every command, "additive only" is the difference between a
   contained change and a plugin-wide one.
5. **Its risky decisions are already-proven ones.** Halt-on-failure with a three-bucket terminal
   report is `ptp-full-apply`'s existing contract, not a new invention. A default of 5 matches
   `review.maxIterations`. The `rounds:` refusal semantics are `fast:`'s, re-pointed.

**What is deliberately deferred out of the recommendation:** per-epic branching/shipping (§4.4 (ii)),
a `backlog.rounds` config key (§10 Q3), priority/estimate/owner fields, and any multi-writer locking.
All are additive later; none is precluded by v1.

---

## 7. Sketch of the recommended shape

```jsonc
// openspec/backlog.json
{
  "version": 1,
  "epics": [
    {
      "id": "BK-0001",
      "title": "Per-epic telemetry rollup",
      "description": "Free-text request; this is what /ptp:full receives verbatim.",
      "status": "pending",                  // pending | in-progress | done | blocked | cancelled
      "dependsOn": ["BK-0002"],             // authoritative; the ONLY field ordering reads
      "dependencyEvidence": {               // why a detected edge exists
        "BK-0002": "both write <telemetry.root>/<epic>/runs.csv"
      },
      "dependencyRejected": ["BK-0005"],    // detection must never re-add these
      "changeEpics": [],                    // after a run: [{ id, attribution }] — see §4.1
                                            // attribution: "terminal-report"          (authoritative)
                                            //            | "folder-diff-unconfirmed"  (provisional)
                                            //            | "user-confirmed-reconciliation" (post-crash)
      "attributionWarnings": [],            // diff prefixes the /ptp:full report did NOT explain;
                                            // persisted (never printed-only), never unioned into
                                            // changeEpics, dispositioned via /ptp:backlog-edit (§4.1)
      "runBaseline": null,                  // durable pre-run openspec/changes/ prefix snapshot;
                                            // set with in-progress, cleared by the final in-session
                                            // write-back for EITHER outcome (done or blocked — the
                                            // blocked case includes an absent/mixed ptp-full report),
                                            // and by the recovery disposition edit that consumes it;
                                            // a lingering value therefore means an UN-RECONCILED
                                            // CRASHED run, and is what reconciles it (§4.1)
      "createdAt": "2026-07-28T09:00:00Z",
      "updatedAt": "2026-07-28T09:00:00Z",
      "notes": ""
    }
  ]
}
```

`/ptp:backlog-run [rounds:{count}]` outer-session flow:

```
1. Parse + strip rounds:{count}   (two-stage detect-then-validate; invalid → REFUSE, before the guard)
2. ptp-branch-guard               (once, for the whole run, in the real outer session — §4.5)
3. Read + validate backlog.json   (absent file / zero epics → STOP saying the backlog is empty and
                                   pointing at /ptp:backlog-add — a no-op, not a defect;
                                   unparseable / cycle / dangling edge / self-edge / duplicate id /
                                   an id in both dependsOn and dependencyRejected (§4.2)
                                     → STOP, naming the defect; the runner never guesses past one)
4. Compute ready set + topo order (deterministic; zero-ready-but-pending → STOP, naming the blockers)
5. Repeat at most N times, INLINE (no nesting, never in parallel):
     RECOMPUTE ready set + topo order from the file   (§4.3 — NOT computed once at step 4;
       a chain BK-0001 ← BK-0002 would otherwise yield one epic per invocation)
     ready set empty? → stop the loop, classified by what remains (same rule as step 4):
       no pending entries left      → clean exhaustion / under-supply (fewer ready than N; report it)
       pending entries still exist  → starvation STOP, classified per §4.3 as at step 4:
                                        blocked-predecessor (expected; point at the manual reset) or
                                        structural (a real file defect; name the cycle / bad edges)
     take the first ready epic:
       mark in-progress + store runBaseline (the openspec/changes/ prefix snapshot) → write file
         ONE durable write, BEFORE ptp-full runs — a crash after this point is reconcilable (§4.1)
       run the ptp-full skill with the epic's description
       WRITE 1 of 2 — record changeEpics (from ptp-full's slice report, cross-checked against the
         folder diff per §4.1) while the status STAYS in-progress and runBaseline STAYS set.
         This is a SEPARATE durable write, deliberately: it is what makes the §4.1 gate's
         "crash between the changeEpics write and the status write" window real rather than
         hypothetical, and it means a non-converged /ptp:full that still minted and applied real
         change folders never loses that link (losing it would orphan them from the backlog).
         The two disagreement shapes are handled DIFFERENTLY and must not be conflated:
           report PRESENT but a diff prefix is unexplained by it → attributionWarnings
             (the report is authoritative and did not claim that prefix, so another session
              plausibly minted it — never union it into changeEpics)
           report ABSENT entirely (crash-free but reportless /ptp:full, per §4.1 source (b)) →
             the diff is the ONLY evidence there is, so its prefixes go into changeEpics as
             folder-diff-unconfirmed and the entry is marked attribution-unconfirmed in the
             report. Routing them to attributionWarnings instead would orphan the link.
       decide converged? from ptp-full's slice report (exact rule below — NOT a judgment call):
         ALL slices in ptp-full-apply's `processed` bucket  → converged
         anything else (a slice in `applied (review pending)` or `never-started`,
           an empty/absent report, or a mixed report)       → NOT converged
       WRITE 2 of 2 — persist the terminal status and clear runBaseline:
         converged?     → done    + clear runBaseline + write file
         not converged? → blocked + record terminal state + clear runBaseline + write file
                          + HALT the run
         (this is the ONLY point at which the RUNNER clears runBaseline, and it is reached only
          after WRITE 1 has captured the evidence; the sole other clear is the out-of-band recovery
          disposition edit of §4.1 — so a lingering runBaseline unambiguously means a crashed run
          that has not yet been dispositioned, §4.1)
6. Terminal report — backlog-level buckets (see below): processed / halted / never-started
   (+ remaining ready count)
```

**The two report vocabularies are deliberately different, and the mapping is stated rather than left
to inference.** `ptp-full-apply`'s three buckets (`processed` / `applied (review pending)` /
`never-started`) describe **slices inside one `/ptp:full` run**; the runner needs its own buckets
describing **backlog epics across the invocation**. Reusing the middle bucket verbatim would be wrong —
"applied (review pending)" is a per-slice state that does not map onto a backlog epic, which is either
finished, the one that halted, or untouched. So:

| Backlog-level bucket | Meaning | Entry status |
|---|---|---|
| `processed` | the epic's `/ptp:full` converged end to end | `done` |
| `halted` | the epic whose `/ptp:full` did not converge and stopped the run (at most one per invocation) | `blocked` |
| `never-started` | ready or pending epics the invocation never reached (rounds exhausted, halt, or an unmet dependency) | unchanged `pending` |

Each epic's own `/ptp:full` output keeps `ptp-full-apply`'s three per-slice buckets **verbatim and
nested underneath** its backlog row, so nothing is renamed or reinterpreted — the runner adds a layer,
it does not redefine the existing vocabulary.

**The slice-to-epic collapse rule is all-or-nothing**, as the flow above states: a backlog epic is
`done`/`processed` **only when every one of its slices landed in `processed`**. A slice sitting in
`applied (review pending)` means code was applied but its review did not converge — treating that as
epic-level success would let the runner start the *next* epic on top of unreviewed code, which is the
exact hazard `ptp-full-apply` halts on ("applying the next story on top of an unreviewed one compounds
risk"). So a mixed report is a halt, the minted ids are still recorded (§4.1), and the nested per-slice
outcome is preserved verbatim so the user can see which slices did land.

---

## 8. What this does NOT do

- Does not commit, push, merge, archive, or deploy.
- Does not modify `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, or
  `ptp-parallel-fanout` — it references them.
- Does not add backlog ids to the `epic:` / `story:` selector grammar.
- Does not run epics in parallel.
- Does not add a config parameter in v1 (so the `config` spec's "every enumeration agrees" obligation
  is untouched).

---

## 9. Assumptions (autonomous mode — each is a real choice made without asking)

1. **Backlog ids are backlog-native** (`BK-NNNN`), not reserved ptp epic numbers. (§4.1)
2. **The file lives at `openspec/backlog.json`**, project-scoped and committed — precedent:
   `openspec/brainstorms/` and `openspec/analysis/` are already ptp-only folders inside `openspec/`.
   It is a plain data file, not an OpenSpec artifact, and is not read by the OpenSpec CLI.
3. **One file, whole-file read-modify-write**, no locking. Backlog edits are user-driven and
   sequential; concurrent writers are out of scope and fan-out is forbidden anyway.
4. **`/ptp:backlog-run` runs every epic on the current feature branch**, guard once at the start,
   never commits/archives/deploys. (§4.4)
5. **Halt-on-failure is the default**, matching `ptp-full-apply`; dependents of a failed epic never run.
6. **`rounds` default is 5, token-only in v1** — no config key, no README config section change.
7. **One round = one backlog epic**, counting epics *started*; a halt consumes the invocation.
8. **`/ptp:backlog-add` is autonomous** — free text in, entry out, no clarifying-question loop
   (mirroring `/ptp:brainstorm`).
9. **An epic's `description` is passed verbatim to `/ptp:full`** as its free-text request; `/ptp:full`
   allocates its own change ids, which are recorded back as `changeEpics`.
10. **Schema carries a top-level `version`** so a later shape change is a migration, not a guess.
11. **Detection may write reverse edges onto existing entries**, but must report every entry it
    modified — and only onto targets that are `pending`, `blocked`, or `cancelled`: an automatic write
    onto a `done` or `in-progress` entry is refused and reported, since §4.3 admits only `pending`
    entries into the ready set, making such an edge unenforceable. (§4.2)
12. **No `priority` field.** Ordering is topological with id-ascending tie-break; a priority dial is
    additive later if a real need appears.
13. **The ready set is recomputed after every epic**, so one invocation can walk a dependency chain;
    it is not a single up-front snapshot. (§4.3)
14. **`cancelled` satisfies a dependency edge; `blocked` and `in-progress` do not.** (§4.3)
15. **`/ptp:backlog-run` is not wrapped in a `ptp-run-at-model` subagent** — the nesting budget is
    spent by `/ptp:full`'s own subagents and its `ptp-full-apply` Workflow, so the loop runs in the
    real outer session and each `/ptp:full` does its own per-slice wrapping. (§4.5)
16. **`changeEpics` is captured from `/ptp:full`'s in-session slice report (authoritative),
    cross-checked against a before/after folder diff of `openspec/changes/` (corroborating only).**
    The diff is **not** trustworthy on its own: forbidding fan-out stops this run from minting ids
    concurrently but cannot stop another session doing so, so a disagreement is **persisted** to
    `attributionWarnings` (not merely printed, and never unioned into `changeEpics`) and dispositioned
    by the user later. (§4.1)
17. **`dependencyRejected` is consulted on the entry being written to**, so a rejected edge cannot be
    resurrected by a later add/edit from the other end. (§4.2)
18. **`changeEpics` is recorded on every epic, converged or not** — a halted `/ptp:full` may still
    have minted real change folders, and dropping the link would orphan them. (§7)
19. **The runner defines its own three backlog-level buckets** (`processed` / `halted` /
    `never-started`) and nests `ptp-full-apply`'s per-slice buckets underneath unchanged; the
    per-slice `applied (review pending)` is deliberately not reused at epic level. (§7)
20. **`blocked` and stale `in-progress` entries are reset manually** via `/ptp:backlog-edit`; a
    failing epic is never auto-retried. (§10 Q4/Q8)
21. **Detection is additive-only**: it may add edges but never removes or rewrites existing ones;
    removal is a user act that lands the edge in `dependencyRejected`, and `dependencyEvidence`
    doubles as the detected-vs-user-entered provenance marker. (§4.2)
22. **Reverse-edge analysis is mandatory on every add/edit**, in both directions — this fixes the
    *candidate scope*, not the *outcome*: detection is LLM judgment and is not reproducible, whereas
    ready-set and ordering are fully deterministic for a given saved file. (§4.2, §4.3)
23. **An id may never be in both `dependsOn` and `dependencyRejected`**; a user explicitly re-adding a
    rejected edge clears the rejection in the same write, and a hand-edited violation is a validation
    error. (§4.2)
24. **A durable `runBaseline` makes a crashed run reconcilable** — written with `in-progress` before
    `/ptp:full` starts, consumed by the stale-entry reset to recover orphaned change folders, and
    cleared by the final in-session write-back on **either** outcome (`done` or `blocked`) **and by
    the recovery disposition edit that consumes it**, so a lingering value means an *un-reconciled
    crashed* run rather than a failed or an already-dispositioned one. (§4.1, §7)
25. **`changeEpics` elements are `{ id, attribution }`, not bare strings**, with a three-valued
    `attribution` (`terminal-report` / `folder-diff-unconfirmed` / `user-confirmed-reconciliation`),
    so a provisional or human-vouched link never masquerades as an authoritative one. (§4.1)
26. **A recovered entry cannot be reset blindly** — `/ptp:backlog-edit` refuses an ordinary reset of a
    stale `in-progress` entry while it holds **any** `changeEpics` id (whatever its attribution — a
    crash between the `changeEpics` write and the status write leaves only `terminal-report` ids)
    **or any undispositioned `attributionWarnings` entry**, and requires an explicit disposition from
    the set §4.1's availability table offers for that entry — **claim** → `blocked` and **rerun
    anyway** → `pending` always, plus **disown** → `pending` **only while no confirmed
    (`terminal-report` / `user-confirmed-reconciliation`) id remains**, since disowning asserts
    nothing was done here and a confirmed id is direct evidence that something was — with any
    warnings dispositioned (promote to `user-confirmed-reconciliation`, or
    dismiss) **in the same edit**, since both are the same "unverified link" hazard. Reconciliation is
    additive, skips ids already listed as warnings, and never downgrades an existing `terminal-report`
    id. (§4.1)
27. **An epic is `done` only if every slice landed in `processed`**; any `applied (review pending)` or
    `never-started` slice means `blocked` and halts the run, so no epic ever starts on top of
    unreviewed code. (§7)
28. **Recovery never yields `done` in v1** — code-review convergence leaves no durable on-disk marker
    (`ptp-review-loop` writes none for `kind = code`), so no post-crash inspection can prove an epic
    finished. `claim` lands on `blocked` and the user re-runs explicitly; `disown` and `rerun anyway`
    return to `pending`. A durable code-review marker is the v2 seam that would allow an
    evidence-based `accept`. (§4.1, §7)

---

## 10. Planning handoff — open choices, confirmations, and deferred follow-ups

Not every item below is an *open question*: the section carries the three kinds of planning follow-up
the header note defines, and each item says which kind it is up front. **Open** (Q1, Q5, Q7, and the
last clause of Q4) is a genuine choice `/ptp:plan` must make; **confirm-and-carry** (Q2, Q6, Q8, the
body of Q4) is already decided here and only needs transcribing into the spec — re-opening it would
re-litigate a settled decision; **deferred** (Q3) is an explicit v2 item recorded with its cost.

- **Q1 — Slice boundaries.** Confirm the three-slice decomposition (file+schema+view / add+edit+detection /
  run+`rounds:`+docs) and whether slice 3 may be planned before slice 2 lands.
- **Q2 — Detection depth: DECIDED, not open.** The v1 input set is fixed at **all backlog entries'
  titles + descriptions, plus the `openspec list --specs` capability-name list, plus the active
  change-folder ids** — **names only**, never full spec or artifact bodies. The spec-name list is
  **kept**: it is a single CLI call returning ~23 short strings, which is negligible next to the
  backlog text already being read, and it is what lets detection notice that two epics target the same
  capability — the highest-signal edge available. `/ptp:plan` transcribes this bound verbatim; only the
  prompt/-implementation shape is left to it, not the scope.
- **Q3 — `backlog.rounds` config key: DECIDED, deferred to v2 — not a `/ptp:plan` decision.** §5, §6,
  §8, and assumption 6 all commit to **no config key in v1** (`rounds` stays token-only), so `/ptp:plan`
  should plan v1 without it rather than re-opening the scope. Recorded here only as the **v2 follow-up
  and its known cost**: adding the key later obliges updating *every* enumeration in
  `skills/ptp-config/SKILL.md` and `commands/config.md` together (registry array, count sentence, menu,
  validation, per-kind subsection, parent-creation clause, error table, hard rules), because the
  `config` spec requires all enumerations to agree — a half-updated registry violates a published spec.
  Retrofitting is cheap **provided it is done in one pass**; that, not the timing, is the real
  constraint.
- **Q4 — Status write-back timing (confirm; §7 already commits to it).** §7's flow **decides**
  crash-visible: `in-progress` is written **before** the epic's `/ptp:full` starts, so a killed session
  leaves a visible stuck `in-progress` rather than an invisible loss, and `/ptp:backlog` surfaces stale
  `in-progress` entries. Recovery is a **manual reconciliation** through `/ptp:backlog-edit` — never an
  automatic retry — and it is **not** merely "reset to `pending`": per §4.1, while the entry holds
  **any** `changeEpics` id **regardless of attribution** (not only `folder-diff-unconfirmed` ones — a
  crash between the `changeEpics` write and the status write leaves only `terminal-report` ids, and
  that entry must be gated too) **or any undispositioned `attributionWarnings` entry**, an ordinary
  reset is **refused** and the user must choose an explicit disposition from the set §4.1's
  availability table offers for that entry (**claim** → `blocked` and **rerun anyway** → `pending`
  always; **disown** → `pending` only while no confirmed id remains), settling any
  warnings in the same edit. The same gate applies to cancelling a `blocked` or stale `in-progress`
  entry (§5), since `cancelled` satisfies dependents' edges. Recovery **never** yields `done` in v1 — no durable artifact can prove
  code-review convergence after a crash (§4.1). The one open part is whether `/ptp:backlog` should
  merely *flag* a stale `in-progress` entry or offer a one-step affordance into that reconciliation.
- **Q5 — `epic:all`-style bulk selector for `/ptp:backlog-edit`.** Out of scope here; confirm.
- **Q6 — Terminal report format (confirm the §7 mapping).** §7 now **decides** it: backlog-level
  buckets are `processed` / `halted` / `never-started`, with each epic's own `/ptp:full` output keeping
  `ptp-full-apply`'s three per-slice buckets verbatim and nested underneath. The middle bucket
  (`applied (review pending)`) is deliberately **not** reused at backlog level because it is a
  per-slice state with no epic-level meaning. Confirm the table in §7 and carry it into the
  `backlog-run` spec.
- **Q7 — v2 inter-epic hook (narrowly open).** §4.4 and §6 already **decide** the substance: v1 does
  not ship an inter-epic hook, and the v1 contract is written so as not to *preclude* one. What is
  genuinely open is only the **documentation question** — whether the `backlog-run` spec should name
  that seam explicitly (an "after each epic, before the next" extension point marked v2) or leave it
  implicit in the ordering of §7's loop. Not open: whether the hook ships in v1 (it does not) and
  whether `/ptp:archive-and-deploy` is the intended v2 filler (it is).
- **Q8 — Cancelled/blocked re-entry (confirm; the body already commits to manual reset).** A later
  `/ptp:backlog-run` **never** retries `blocked` entries automatically — the user resets them to
  `pending` via `/ptp:backlog-edit`, so a failing epic is never silently retried in a loop. This is
  already load-bearing elsewhere: §4.3 admits only `pending` entries into the ready set and treats a
  `blocked` **dependency target** as unsatisfied, and §7 writes `blocked` on a halt. `cancelled` is
  terminal by choice and is likewise never auto-revived (it *satisfies* dependents' edges per §4.3, so
  it unblocks them rather than stranding them). Confirm and carry into the spec.
