---
description: Refresh a game repo to a newer Bloxkit snapshot and write upgrade reports before gameplay validation.
argument-hint: "[--source-repo ../bloxkit-ai]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the bloxkit-ai repo root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /upgrade-project $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/upgrade-project`

Manual follow-up:

- Review reports/upgrade-plan.md.
- Review reports/upgrade-diff-summary.md.
- Re-run /setup, /test, and /runtime after the upgrade.
