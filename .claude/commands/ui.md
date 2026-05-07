---
description: Validate and rebuild canonical Roblox UI specs from supported prefab workflows.
argument-hint: "[validate] [build]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /ui $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/ui validate`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
