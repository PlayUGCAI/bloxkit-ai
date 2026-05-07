---
description: Add the built-in RobloxUI shop prefab and immediately generate preview artifacts.
argument-hint: "[--theme simulator] [--prompt \"premium pet shop\"]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /ui-add-shop $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/ui-add-shop`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
