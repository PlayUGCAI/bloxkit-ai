---
description: Diagnose toolchain, install, and generated-project issues, then run safe repairs.
argument-hint: "[--dry-run]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /fix-myself $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/fix-myself --dry-run`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
