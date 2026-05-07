---
description: Create a new feature spec and any starter UI scaffolds needed for it.
argument-hint: "\"Feature Name\" [--systems ui,inventory] [--summary \"One line summary\"]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /new-feature $ARGUMENTS`.
- If the user did not provide required arguments, ask for them before running the command.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/new-feature "Inventory Upgrade Loop" --systems ui,inventory`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
