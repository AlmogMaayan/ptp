## Decision

Register a new **top-level** config enum `tdd-plugin` (`superpowers | ptp`, default `ptp`) as a
sibling of `tdd`, mirroring the `tdd` pattern exactly: a registry entry in `skills/ptp-config/SKILL.md`
(`:222-231`, the parameter-count sentence `:235`, the menu `:311`, the enum-menu subsection `:539-548`,
the error-handling row `:865`, the safe-merge top-level-key clause `:786`, the never-write-out-of-enum
hard rule `:931`), an ADDED requirement in `openspec/specs/config/spec.md` mirroring *The top-level tdd
configuration key* (`:1302-1375`), one README config row beside `tdd` (`README.md:77`), and one
key-owner entry in `skills/ptp-workspace/SKILL.md:412`. The value is read through the existing layered
merge (owned by `ptp-workspace`, unchanged) and is **resolved once in the outer session** at the same
step-4 slot where `roles.main` is resolved (`skills/ptp-run-at-model/SKILL.md:141-146`) — a pure,
forgiving config read that spawns nothing and STOPs on nothing. Nothing consumes the resolved value in
this slice; later slices (`0073_02`+) are its first readers.

## Alternatives

- Resolve `tdd-plugin` lazily where `tdd` is read today (later, per-consumer) — rejected: a Codex
  main run shells out in step 5 with no Skill tool, so the choice must be made **before** the spawn;
  step 4 is the earliest slot where the outer session can carry it verbatim into every branch
  (`ptp-run-at-model:141`, brainstorm §1).
- Nest the key under a parent object (e.g. `tdd.plugin`) — rejected: it is a sibling of `tdd`, not a
  facet of it; `tdd` keeps its `advisory|mandatory` meaning and callers untouched, and a top-level
  scalar matches the `tdd` precedent (`config/spec.md:1304-1305`).
- Host the validity rule in the owner skill (`ptp-skill-contract`) now — rejected: the `tdd`
  precedent puts the validity/resolution rule in the config spec and leaves the owner (`ptp-workspace`
  list → `ptp-test-driven-development`) a pointer only; `ptp-test-driven-development` carries no
  formal `tdd` validity block (`ptp-test-driven-development/SKILL.md` mentions `tdd` in prose only).
  The `ptp-skill-contract` coexistence-policy rewrite is slice `0073_07`, out of this slice.

## Assumptions

- **Owner is `ptp-skill-contract`.** brainstorm §7/assumption `:102` names it; it hosts the
  coexistence policy and is not one of the seven replacement skills. Listed as a pointer in
  `ptp-workspace:412`; its policy text is `0073_07`'s job, so `ptp-skill-contract` is not edited here.
- **Enum shape / default:** `superpowers | ptp`, default `ptp` — the default preserves today's sole
  supported environment exactly (brainstorm §1, §7 draft `:64-69`).
- **Layered merge is reused, not redesigned.** `ptp-workspace`'s per-key forgiving contract
  (`ptp-workspace/SKILL.md:385-415`) applies uniformly; `tdd-plugin` adds no parent-shape rule (it is
  top-level, like `tdd` — `config/spec.md:1312-1313`), resolves trimmed/lowercase, defaults to `ptp`
  when no layer supplies a valid value, and never throws/STOPs.
- **Step-4 read is additive and per-key.** The "exactly one layered config read on the off path"
  guarantee at `ptp-run-at-model:152-154` is scoped to `telemetry.mode`; the new `tdd-plugin` read is
  a separate key alongside the existing `roles.main` read, so it does not touch that guarantee.
- **Resolve-only in this slice.** No apply gate, review loop, reviewer, planner, or prompt surface
  consumes the value; every command behaves identically to before. The directive emission, hard-stop,
  call-site restoration, and Codex delivery are slices `0073_02`–`0073_06`.
- The `/ptp:config` editor stays STRICT (writes only the two enum strings) and the resolver FORGIVING,
  matching every other ptp key (`config/spec.md:1325-1327`).
