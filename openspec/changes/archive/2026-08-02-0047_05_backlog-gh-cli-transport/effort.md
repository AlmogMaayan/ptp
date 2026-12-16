opus.xhigh

Judged from `tasks.md`'s fourteen tasks, not from the planning effort.

**Model: `opus`.** Three of the rubric's four model triggers fire.

- **The deliverable is normative prose, so wording precision *is* the product.** Tasks 1–5 author a new
  ~800-line single-source-of-truth contract whose every clause is an obligation two later slices
  (`0047_06`, `0047_07`) will read as a seam. In a code change, "approximately right" is a style note; in
  a contract that says *only a zero exit is success* and *a zero exit whose stdout does not parse is a
  failure, never an empty result*, an approximately-right sentence is the defect. Task 5's
  shell-invocation contract has **no predecessor** to copy from — it is written from first principles
  against verified `gh` behaviour.
- **Blast radius.** The change deletes a skill that every one of the five `/ptp:backlog*` commands cites
  by name, retires a published configuration key, and retires a whole spec capability (ten
  requirements). Eleven live files change.
- **Cross-cutting.** One skill created, one deleted, three skills, six command files, and `README.md`
  re-pointed, with four spec deltas that must stay consistent with all of them.

The remaining trigger — *design judgment left open* — does **not** fire: `design.md` settles the stage
machine, the verdict mapping, every record field, the label set, the repair ladder, and the
`archiveReachable` binding. That absence lowers the effort band's candidacy, not the model, per the
rubric's "never lowers MODEL" clause.

**Effort: `xhigh`.** The work straddles `high` and `xhigh`, so it rounds **up**, and the deciding factor
is how many ways it can be got *subtly* wrong while looking finished:

- **Interacting constraints across a concurrently-planned sibling.** `0047_02_backlog-config-gate-enforcement`'s
  gate-before-branch-guard ordering, its gate-as-first-action rule, its exactly-one-refusal-per-writer
  rule, and its per-value provenance discipline must survive **unweakened** while exactly three of its
  `mcpServer`-specific limbs are amended. Task 11 edits four writer files whose refusal grounds change
  from three to two — the single most available implementation error is adding a *second* refusal block,
  which violates a published spec requirement and is invisible without the `grep -c` assertion.
- **Non-obvious wiring that must be preserved rather than rebuilt.** `archiveReachable`'s field name and
  its three literals are kept **verbatim** specifically so `ptp-backlog` §*Degraded scope* needs no edit;
  the three verdict names and their per-verdict stop scoping are kept byte-for-byte so `0047_02`'s
  consumer table and `ptp-backlog`'s read-protocol step 1 need no edit. Both are easy to "improve" into
  a break.
- **An exhaustive sweep whose failure mode is silence.** Task 13 asserts the absence of four residues —
  `ptp-github-projects-mcp`, `mcp__`, `mcpServer`, and "three grounds" / "seven labels" — across seven
  directories, while Task 12 must *not* rewrite historical `README.md` changelog rows that legitimately
  name all of them. A missed hit leaves a dangling reference; an over-eager fix rewrites history.
- **An archive-order coupling.** These deltas are authored against the post-`0047_02` spec state, so
  removing ten requirements only succeeds if `0047_02` archives first — a sequencing constraint the
  implementer must carry, not discover.

**Round-down trigger: evaluated and NOT fired.** `tasks.md` does leave no design judgment open — every
task names its files, its concrete edit, and a runnable verification — which satisfies the trigger's
first condition. But the trigger explicitly does not fire where the **residual risk is executional
rather than design**, and that is exactly this change's profile: the decisions are all made, and what
remains is authoring several hundred lines of exact normative language and executing a residue sweep
that fails silently. The effort band therefore stays at `xhigh`.
