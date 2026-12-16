## ADDED Requirements

### Requirement: The config editor does not call the Codex family entries unread

Because the Codex lookup chain owned by `ptp-codex-mode` reads them, the `/ptp:config` editor SHALL NOT state that the `codex.<family>` entries are read by no command.  For those five entries this SHALL take precedence over the no-reader statement of *The parameter registry carries per-family model entries*.

#### Scenario: Selecting a Codex family entry shows no unread notice

- **WHEN** the user selects `codex.apply-review` in `/ptp:config`
- **THEN** the editor does not state that no command reads the entry
