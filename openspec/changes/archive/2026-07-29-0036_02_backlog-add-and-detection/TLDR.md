# TLDR — 0036_02_backlog-add-and-detection

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add `/ptp:backlog-add` — free text in, one backlog entry out, no questions asked
— and define, on the `ptp-backlog` skill, exactly what "detect dependencies on other epics" means:
look both ways, only ever add edges, always say why, and never silently touch a record the user did
not mention.

## What changes

- **New command `/ptp:backlog-add`.** Takes a free-text epic request, allocates a backlog id, writes
  one `pending` entry whose `description` keeps the request text substantively verbatim, after any
  `model:` override token is stripped (it is what `/ptp:full` later receives), runs detection, and
  stops. Autonomous — no clarifying questions.
- **New dependency-detection contract on `skills/ptp-backlog/SKILL.md`**, written so
  `/ptp:backlog-edit` (slice `0036_03`) reuses it unchanged:
  - **Bounded inputs** — all entries' titles and descriptions (read in full — they carry the signal),
    plus the `openspec list --specs` capability names and the active change-folder ids, those two as
    **names only**. Never a spec body, artifact, or source file.
  - **Both directions, always** — edges out of the new entry *and* edges from existing entries onto
    it. Mandatory, so a missing edge is a judgment call rather than a direction nobody looked at.
  - **Additive only** — detection may add an edge, never remove or rewrite one, and never writes to
    `dependencyRejected`. Removing an edge is a user act.
  - **Evidence is provenance** — every edge detection writes gets a one-line rationale, and detection
    writes one for nothing else, so an unmarked edge is one detection did not add. A convention over
    detection's own writes, not a guarantee about a hand-edited file.
  - **Rejections are checked on the entry being written to**, so a rejection recorded on one entry
    cannot be resurrected by a later add from the other end of the edge.
  - **No automatic writes onto `done` or `in-progress` entries** — refused and reported with the
    target's status, since such an edge is unenforceable or lands on an epic that is running.
  - **One atomic cycle check** over the complete candidate set — if the result is cyclic, all
    candidate edges are dropped together and the cycle is named. The entry is still created.
  - **Nothing silent** — the report names every entry modified and every edge refused, with reasons.
- **README** gains catalog and Quick-reference entries for `/ptp:backlog-add`.

## Surface area

**Files**
- `commands/backlog-add.md` — added — the thin autonomous entry point; delegates all methodology to the `ptp-backlog` skill.
- `skills/ptp-backlog/SKILL.md` — modified — gains the `## Dependency detection` section (five phases, additive-only prohibitions, evidence provenance, report obligation).
- `openspec/changes/0036_02_backlog-add-and-detection/specs/backlog/spec.md` — added — ten additive requirements covering the add command, the input bound, bidirectional analysis, additive-only writes, evidence, the write-target rejection rule, status-aware refusal, the atomic cycle check, the report, and the README obligation.
- `README.md` — modified — command catalog entry and Quick-reference line for `/ptp:backlog-add`.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — possibly modified — a single patch bump covers the epic; skip if a sibling slice already bumped.

**Classes / components**
- None — no new skill and no workflow; `ptp-backlog` is extended, and `ptp-change-selector`,
  `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, and `ptp-parallel-fanout` are referenced
  and unmodified.

**Methods / functions**
- None — this repository's artifacts are prose commands, skills, and specs.

**Models / data**
- Backlog entry — written for the first time by this slice (schema owned by `0036_01`). As
  **composed in memory**: `status` `pending`, verbatim `description`, empty `dependsOn` /
  `dependencyEvidence` / `dependencyRejected` / `changeEpics` / `attributionWarnings`, null
  `runBaseline`. As **persisted**, `dependsOn` and `dependencyEvidence` also carry whatever forward
  edges detection accepted — entry and edges land in the one whole-file write.
- `dependencyEvidence` — given its meaning here: a map from edge-target id to a one-line rationale,
  serving as the detected-versus-user-entered provenance marker.
- Candidate edge set — added — the in-memory all-or-nothing unit the cycle check evaluates, never
  written partially.
