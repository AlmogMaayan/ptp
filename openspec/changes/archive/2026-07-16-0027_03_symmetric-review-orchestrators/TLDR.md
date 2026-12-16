# TLDR — 0027_03_symmetric-review-orchestrators

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Rewire ptp's dual-reviewer orchestrators from "Superpowers loop then Codex
loop" to a symmetric "main loop then reviewer loop," so review flows can run Codex-main/Claude-
reviewer — while keeping the default (Claude main) byte-identical, including the machine
terminalState gate.

## What changes
- The four `*-full` review orchestrators + skills + the shared `ptp-review-loop` order phases as
  main-then-reviewer (roles via 0027_02).
- The `-full` family (`full`/`full-run`/`brainstorm-full`/`prd-full`) runs the symmetric review.
- `workflows/ptp-full-run.js` prompt/labels generalized; machine `terminalState` enum unchanged.
- Terminal/skip labels name the actual reviewer; reviewer=codex strings stay byte-identical; a
  Claude reviewer always runs so no Claude-skip state is added.
- Convergence gates and mode-skip=gate-success preserved symmetrically.

## Surface area
- **Files:**
  - `commands/review-full.md`, `commands/review-plan-full.md`,
    `commands/review-brainstorm-full.md`, `commands/review-prd-full.md` — modified — phase
    ordering + reviewer-named labels.
  - `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`,
    `skills/ptp-review-loop/SKILL.md` — modified — phase ordering / labels / markers.
  - `commands/full.md`, `commands/full-run.md`, `commands/brainstorm-full.md`,
    `commands/prd-full.md` and skills `ptp-full`, `ptp-full-run`, `ptp-brainstorm-full`,
    `ptp-prd-full` — modified — symmetric review phase.
  - `workflows/ptp-full-run.js` — modified — prompt/labels generalized; machine enum unchanged.
- **Classes / components:** None
- **Methods / functions:** `ptp-full-run.js` review-agent prompt/labels (telemetry fields
  optionally renamed `mainFixes`/`reviewerFixes`).
- **Models / data:** No new data; machine `terminalState` enum (`BOTH_PHASES_DONE`, `PHASE1_CAP`,
  `PHASE2_CAP`) preserved unchanged.
