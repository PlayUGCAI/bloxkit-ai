---
description: Render a fast static preview artifact for the current RobloxUI screen.
argument-hint: "[Screen.Shop]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /ui-preview $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/ui-preview`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
