# TLDR — 0050_02_pre-dispatch-body-presence-guard

*Human-facing summary. NOT a source of truth and NOT an implementation input — see `proposal.md` /
`design.md` / `tasks.md` / `specs` for the authoritative detail.*

**In one sentence:** Nothing in ptp ever checked, immediately before dispatching a composed body or title
to a GitHub mutation, that the value was actually **there** — so an empty string sailed through every check
and wiped a live issue; this slice adds the sixth emission obligation that verifies it, refuses before
dispatch when it cannot, and never mistakes an unreadable value for a deliberately empty one.

## What changes

- **A sixth emission obligation** in `ptp-backlog-write`'s one normative obligation set: immediately before
  the dispatch that carries it, a composed value must be verified **present** and **byte-identical to what
  was composed** — which, where a non-empty value was composed, makes it **non-empty** too. The byte match
  is **unconditional**, so a composed-*empty* value clobbered to non-empty text refuses as well. Failure
  **refuses before dispatch**; an unverified value is never dispatched.
- **Emptiness is admissible only when it was composed.** An empty value is never self-certifying, so an
  empty-because-unreadable value is never conflated with an intentionally empty body — and a legitimately
  empty body still dispatches normally. The `runBaseline` clear is untouched: it is an empty *block key
  value* inside a *non-empty body*.
- **The guard binds the title carrier too**, on every route, one dispatch carrying both carriers. An empty
  composed title always refuses, the schema making `title` non-empty.
- **A new subsection places the guard** against the four existing pre-dispatch mechanisms and states, one
  by one, that it contradicts none of them: it reads no board state, adds no round trip, is not a *third
  check*, does not weaken the snapshot rule, is not a lock, and is disjoint by trigger from the compose
  read's failure path.
- **The obligation names no construction form** — no heredoc, no file, no substitution, no shell — so it
  catches an empty value however it went missing, which is what makes it complementary to the sibling slice
  rather than redundant with it.
- **The transport contract's citation is corrected**: *five* obligations → *six*, with *no sixth obligation
  is added* restated as the **per-route** prohibition it always was.
- **The passthrough value-subject rule** — the one substantive edit in the transport contract. An argument
  spelled `body=` is a present, non-empty **argument** whose **value is empty**, so an obligation whose
  subject is the composed *value* binds the **portion after the first `=`**, never the whole element.
  Without this, the guard would pass on precisely the incident's input.
- **Nothing is added to any enumeration** — the six outcomes, six verdicts, three stages, five carriers,
  two check categories, four buckets and five journal columns are all unchanged.

## Surface area

**Files**

- `skills/ptp-backlog-write/SKILL.md` — modified — obligation 6, its supporting subsection, and the
  `1–5` → `1–6` citation in the realization paragraph.
- `skills/ptp-github-projects-gh/SKILL.md` — modified — rule 3a's count, its no-per-route-addition clause,
  and the passthrough value-subject rule.
- `openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/backlog/spec.md` — added — a `MODIFIED`
  delta on *A composed multi-line body reaches the transport as one intact argument*, with scenarios for a
  refusal on an unverifiable value, a legitimately empty body being dispatched, and an empty composed title
  refusing.
- `openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/github-projects-gh/spec.md` — added — an
  `ADDED` delta carrying the value-subject rule as its own requirement.

**Classes / components**: None — the plugin is prose; no executable component exists to change.

**Methods / functions**: None — no JavaScript, workflow script or executable gate is added or edited.

**Models / data**: None — the entry model, its ten fields, the board field mapping, the status option table
and every configuration value keep their shape. No field becomes checked, and no schema field is added,
removed or re-typed.
