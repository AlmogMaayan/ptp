# Tasks — 0026_01 codex config example uses an unmistakable placeholder model id

> For Claude: implement task-by-task. This is a documentation-only change to `README.md`; there is no
> code or automated test — verification is by grep/read of the rendered text.

## Task 1: [x] Swap the fictional model id for an unmistakable placeholder

**Files:**
- Modify: `README.md` (the fenced JSON block under `## Configuration`, ~line 137)

**Step 1:** In the config example block, change the line `    "model": "gpt-5.6",` to
`    "model": "<your-codex-model-id>",`. Leave `mode: "auto"` and `reasoningEffort: "high"` unchanged.

**Step 2:** Verify the swap.
Run: `grep -n 'gpt-5.6' README.md` → Expected: no matches.
Run: `grep -n '<your-codex-model-id>' README.md` → Expected: one match on the example line.

## Task 2: [x] Add the caveat sentence after the example block

**Files:**
- Modify: `README.md` (blank line immediately after the config example block's closing fence,
  before the `### codex.mode` heading, ~line 142)

**Step 1:** Insert a single caveat sentence (its own paragraph) after the block's closing ``` fence and
before `### codex.mode`. Use text equivalent to:

> The `model` value above is an illustrative placeholder — replace it with a model id your own Codex
> CLI/account actually supports, or omit the key to use the model from your `~/.codex/config.toml`. A
> value Codex doesn't recognize is rejected, and Codex falls back to its own default model.

**Step 2:** Verify placement.
Read the region around the config example block and confirm the caveat sits between the fenced JSON
block and the `### codex.mode` heading, and that the `### codex.mode` section content is otherwise
unchanged.

## Task 3: [x] Final verification (maps to proposal Success criteria)

**Step 1:** `grep -n 'gpt-5.6' README.md` → no matches (string fully removed from README).

**Step 2:** Confirm the example `codex.model` value is exactly `"<your-codex-model-id>"` and the caveat
sentence is present adjacent to the example, warning the value must be an account-supported model id
(or omitted) and that an unrecognized value is rejected and falls back.

**Step 3:** Run `npx -y openspec validate 0026_01_codex-model-example-placeholder --strict` → Expected:
passes with no errors.
