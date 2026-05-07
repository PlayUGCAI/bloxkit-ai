---
description: Add the built-in RobloxUI popup prefab and immediately generate preview artifacts.
argument-hint: "[--theme simulator] [--prompt \"confirm purchase\"]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /ui-add-popup $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/ui-add-popup`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
