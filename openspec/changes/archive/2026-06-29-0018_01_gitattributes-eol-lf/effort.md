haiku.low

Mechanical, fully-specified change: create one repo-root `.gitattributes` file with two literal lines,
run `git add --renormalize .`, and verify with `git check-attr` / `git ls-files --eol`. No code, no
state, no tests to design, and every task spells out the exact command and expected output. The only
judgment is confirming `git status` shows no unintended churn, which is a simple inspection. Haiku at
low effort is sufficient.
