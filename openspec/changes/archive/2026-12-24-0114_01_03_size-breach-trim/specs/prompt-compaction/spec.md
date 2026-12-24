## MODIFIED Requirements

### Requirement: A later fresh-process iteration carries only the current phase contract

On any review iteration after the first that runs in a **fresh** Codex process, the prompt SHALL carry
the current text of that kind's **effective** required set — the fixed required set plus, when that
iteration carries a disputed-source finding, `brainstorm.md` — and the compact open and rejected finding state.  It SHALL NOT carry an earlier version of any artifact,
an unchanged file outside that set, or iteration history, except the trim record on the extra review after a size trim.

#### Scenario: iteration two re-inlines current text only

- **WHEN** a second closed-book iteration runs in a fresh Codex process after a fix pass
- **THEN** the prompt carries the current text of the required set and the compact finding state, and
  carries no pre-fix version of any artifact and no narration of what the previous iteration did

#### Scenario: the extra review carries the trim record

- **WHEN** the extra review after a size trim runs in a fresh Codex process
- **THEN** the prompt also carries each trim edit's before and after text, and no full pre-trim document
