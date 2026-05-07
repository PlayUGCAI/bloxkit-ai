---
description: Add the built-in RobloxUI inventory prefab and immediately generate preview artifacts.
argument-hint: "[--theme simulator] [--prompt \"weapon loadout with rarity tags\"]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /ui-add-inventory $ARGUMENTS`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/ui-add-inventory`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
