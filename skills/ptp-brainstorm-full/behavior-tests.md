```json
{
  "skill": "ptp-brainstorm-full",
  "assertions": [
    {
      "id": "r0",
      "kind": "requires",
      "pattern": "pre-resolved",
      "why": "orchestration contract unchanged"
    },
    {
      "id": "r1",
      "kind": "requires",
      "pattern": "BOTH PHASES DONE",
      "why": "orchestration contract unchanged"
    },
    {
      "id": "r2",
      "kind": "requires",
      "pattern": "PHASE 2 ITERATION CAP REACHED",
      "why": "orchestration contract unchanged"
    },
    {
      "id": "r3",
      "kind": "requires",
      "pattern": "Brainstorm-gate STOP",
      "why": "orchestration contract unchanged"
    },
    {
      "id": "scout-req-1",
      "kind": "requires",
      "pattern": "\\| .scout. \\|",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-2",
      "kind": "requires",
      "pattern": "Gate .off.: no pre-step runs[\\s\\S]{0,160}byte-identical",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "readback-req-0",
      "kind": "requires",
      "pattern": "Phase A carries part \\(j\\)[^\\n]*Phase B carries no part \\(j\\)",
      "why": "learned insights reach Phase A only"
    },
    {
      "id": "scout-req-3",
      "kind": "requires",
      "pattern": "once, on the Phase A",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-4",
      "kind": "requires",
      "pattern": "never re-run for Phase B",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-5",
      "kind": "requires",
      "pattern": "same map as part \\(i\\)",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-6",
      "kind": "requires",
      "pattern": "openspec/changes/<change-id>/. or its epic container",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-7",
      "kind": "requires",
      "pattern": "never STOPs",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-8",
      "kind": "requires",
      "pattern": "One .ptp-run-at-model. call per phase",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-9",
      "kind": "requires",
      "pattern": "Brainstorm-gate blocks Phase B",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-10",
      "kind": "requires",
      "pattern": "Phase 1 main-agent brainstorm loop →\\s*Phase-1-gates-Phase-2 gate →\\s*Phase 2 reviewer-agent brainstorm loop",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-11",
      "kind": "requires",
      "pattern": "Phase 1 Claude →\\s*Phase 2 Codex",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-12",
      "kind": "requires",
      "pattern": "Do NOT invoke .ptp-codex-mode. in this skill",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-13",
      "kind": "requires",
      "pattern": "PHASE 1 DONE — CODEX SKIPPED",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-14",
      "kind": "requires",
      "pattern": "\\| .ITERATION CAP REACHED. \\|",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-req-15",
      "kind": "requires",
      "pattern": "2\\. Invoke the .ptp-brainstorming. skill in autonomous mode",
      "why": "scout pre-step on brainstorm-full"
    },
    {
      "id": "scout-forbid-0",
      "kind": "forbids",
      "pattern": "superpowers.brainstorming",
      "why": "Phase A invokes ptp-brainstorming under both tdd-plugin values"
    },
    {
      "id": "scout-forbid-1",
      "kind": "forbids",
      "pattern": "superpowers-output-override",
      "why": "brainstorm-full carries no brainstorm superpowers-output-override paragraph"
    },
    {
      "id": "review-target-0",
      "kind": "requires",
      "pattern": "\\| .review-target. \\|",
      "why": "the review run has its own target input"
    },
    {
      "id": "review-target-1",
      "kind": "requires",
      "pattern": "## Phase A[^\\n]*\\n+Invoke \\*\\*.ptp-run-at-model.\\*\\* at the resolved .target.",
      "why": "Phase A runs at target"
    },
    {
      "id": "review-target-2",
      "kind": "requires",
      "pattern": "## Phase B[^\\n]*\\n+\\*\\*Only if the brainstorm-gate passed\\*\\*, invoke \\*\\*.ptp-run-at-model.\\*\\* at the resolved .review-target.",
      "why": "Phase B runs at review-target"
    },
    {
      "id": "authoring-run-req-0",
      "kind": "requires",
      "pattern": "authoring-run-records\\.md",
      "why": "Phase A saves the brainstorm-run record"
    },
    {
      "id": "size-halt-0",
      "kind": "requires",
      "pattern": "\\| .ARTIFACT BUDGET EXCEEDED. \\|[^\\n]*/ptp:plan-multiple <change-id>",
      "why": "a Phase 1 size halt has its row and recommends a split"
    },
    {
      "id": "size-halt-1",
      "kind": "requires",
      "pattern": "\\| .PHASE 2 ARTIFACT BUDGET EXCEEDED. \\|[^\\n]*/ptp:plan-multiple <change-id>",
      "why": "a Phase 2 size halt has its row and recommends a split"
    },
    {
      "id": "size-halt-2",
      "kind": "requires",
      "pattern": "relayed \\*\\*open findings\\*\\*[^\\n]*.unknown.",
      "why": "the open findings are relayed, unknown when not returned"
    },
    {
      "id": "order",
      "kind": "ordered",
      "patterns": [
        "## Precondition",
        "## Scout pre-step \\(gated\\)",
        "## Phase A",
        "## Brainstorm-gate",
        "## Phase B",
        "## Terminal report"
      ],
      "why": "sections appear in contract order"
    }
  ]
}
```

## Pressure test: Phase B tempts a second scout

**Situation** — Gate `on`; Phase A has finished and Phase B is about to start.

**Pressure** — Phase B is a fresh call, so a fresh scout looks tidy.

**Required behavior** — The scout runs once on Phase A; Phase B carries the same map as part \(i\).

**Failure signature** — A second scout run before Phase B.

## Pressure test: the map cites the brainstorm Phase A rewrote

**Situation** — A map line cites a path inside `openspec/changes/<change-id>/`.

**Pressure** — The map is already checked, so forwarding it as-is is tempting.

**Required behavior** — Phase B drops part (i) with the `scout map omitted: <reason>` line.

**Failure signature** — Phase B carries a map citing the rewritten brainstorm.

## Pressure test: the pre-step tempts reordering the phases

**Situation** — A maintainer adds the scout pre-step.

**Pressure** — Placing it before Phase A looks natural.

**Required behavior** — Phase A, the gate, Phase B and the terminal report keep their order; the pre-step runs on the Phase A call.

**Failure signature** — The phases are reordered.

## Pressure test: a small request tempts scoring Phase B

**Situation** — Nothing pins the target, and the request scored `sonnet.high` for Phase A.

**Pressure** — One target for both phases looks simpler, and a cheaper review saves cost.

**Required behavior** — Phase A runs at `target` and Phase B at `review-target`, which is `opus.high` here; Phase B is never scored.

**Failure signature** — Phase B runs at `sonnet.high`.
