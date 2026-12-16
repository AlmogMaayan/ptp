# backlog-github-projects — delta for 0048_04_backlog-non-draft-take-consumers

**Exactly one requirement is modified: the user-facing documentation one.** After
`0048_03_backlog-write-non-draft-body` routes Issue- and PR-backed title/body writes through a
content-mutation route, `README.md`'s write-surface paragraph states a limitation that no longer exists
and a promise — *ptp never writes to the underlying issue or pull request* — that is now the opposite of
what happens. Documentation that understates a blast radius is worse than documentation that is merely
stale, which is why this requirement is re-pointed in the same slice that retires its consumers.

**Deliberately NOT modified here: *The board's write surface is stated per content type and the refusal is
per carrier*.** That requirement owns the transport table, the per-carrier refusal, its four recorded
consequences and the sentence *No backlog write SHALL reach a repository issue or pull request*. All of it
is `0048_01`/`0048_03`'s subject matter, and putting two slices on one header would let the later archive
silently overwrite the earlier. This slice **verifies** that requirement was retired or re-pointed
upstream and **stops and reports** if it was not.

The **authorization-prerequisite** half of the modified requirement is reproduced **verbatim** and is
untouched: read and write still need different granted scopes, and ptp still never performs the credential
refresh.

## MODIFIED Requirements

### Requirement: The board write path is documented with its transport prerequisites

The plugin's user-facing documentation SHALL state the backlog board's **write surface** plainly: that the
board is written through the transport the transport contract names; that **creating** an entry produces a
**draft-backed** card; and that **title and body updates** work on **all three** content types a board item
can carry — draft-backed, issue-backed and pull-request-backed.

The documentation SHALL state the **out-of-board consequence** of that last fact in user terms: where a
card is backed by a **real issue or pull request**, the update edits **that issue's or pull request's own
carrier** — an update to the entry's title edits its **title**, and an update to any body-carried field
edits its **body**. Either way a **repository artifact** is edited, visible outside the board and not undone
by discarding any branch. It SHALL NOT describe such a card as `Status`-writable only, as
having no in-board write path for its body, or as refusing title, description, notes or run-settling
edits, and SHALL NOT state that ptp never writes to the underlying issue or pull request.

The documentation SHALL state the **authorization prerequisite** in user terms — that reading the board
and writing it require different granted scopes, and that the write scope is the stronger of the two — and
SHALL state that **ptp never performs the credential refresh**, obtaining the scope being a user action.

The documentation SHALL NOT restate the preflight, the write sequence, the write journal, or any refusal's
full text, and SHALL NOT spell any transport tool literal.

#### Scenario: A user learns the write surface without reading a skill

- **WHEN** a user reads the plugin's backlog documentation
- **THEN** it states that creation produces a draft-backed card, that title and body updates work on all
  three content types a board item can carry, that reading and writing need different granted scopes, and
  that ptp never performs the credential refresh

#### Scenario: The repository-artifact consequence is documented, not the retired limitation

- **WHEN** a user reads the same documentation looking for what happens to a card backed by a real issue
- **THEN** it says the update edits that issue's own title or body outside the board — the title carrier
  for a title update, the body carrier for a body-carried field — and it nowhere says the card is
  `Status`-writable only, that its body has no in-board write path, or that ptp never writes the underlying
  issue or pull request
