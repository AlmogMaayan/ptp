# TLDR — 0048_03_backlog-write-non-draft-body

*Human-facing summary. NOT a source of truth and NOT an implementation input — see `proposal.md` /
`design.md` / `tasks.md` / `specs` for the authoritative detail.*

**In one sentence:** The backlog's write path stops refusing title/body edits on issue- and
pull-request-backed board cards and routes them through a content mutation instead — which means a backlog
write can now edit a live repository Issue or Pull Request, so the contract records that cost and reports
it after the fact.

## What changes

- The compose read returns `__typename` plus `id` / `title` / `body` for **all three** content types, not
  for drafts alone.
- WRITE 2's dispatch table gains **one route per content type**: the draft item-edit call, and the
  `updateIssue` / `updatePullRequest` content mutation for issues and pull requests — each addressed by the
  **content** node id. W1 and W3 are untouched; `Status` stays on the field-value route for all three.
- The content type observed immediately before dispatch now **selects the route** instead of deciding a
  refusal. Two fail-closed leaves replace that refusal: an unrecognized content type, and a routable type
  whose content node id the read did not return.
- *One dispatch carries both carriers* holds on all three routes; *both values are always sent* is scoped
  to the draft route, so a title-only edit no longer rewrites a repository body it was never told to touch.
- The per-carrier refusal, its four consequences, and premise 2's two `none in-board` rows are retired —
  issue- and PR-backed entries' edits, settling writes and the runner's take become ordinary writes. No
  bucket, terminal state, verdict or skip-and-continue behaviour is removed.
- The `gh issue edit` / `gh pr edit` rejection becomes a **recorded reversal**: the coordinate ground
  dissolved, the blast-radius ground is accepted, and both commands stay rejected as mechanisms.
- A **report obligation** is added — an operation that dispatched a content mutation names the content type
  and states that a repository object was edited.

## Surface area

**Files**

- `skills/ptp-backlog-write/SKILL.md` — modified — the whole change; the per-content-type payload route,
  the retired refusal, and the recorded reversal all live here.
- `openspec/changes/0048_03_backlog-write-non-draft-body/specs/backlog/spec.md` — added — write-sequence
  transport bindings, the joint-dispatch rule, the dispatch-coordinate requirement, and the
  repository-edit report obligation.
- `openspec/changes/0048_03_backlog-write-non-draft-body/specs/backlog-github-projects/spec.md` — added —
  the per-content-type write surface whose refusal is retired.

**Classes / components**: None — the plugin is prose; no executable component exists to change.

**Methods / functions**: None — no JavaScript, workflow script or executable gate is added or edited.

**Models / data**: None — the entry model, its ten fields, the board field mapping and every configuration
value keep their shape. The entry `id` remains the `PVTI_` project item node id; the content node id is a
dispatch coordinate only and never enters the entry model.
