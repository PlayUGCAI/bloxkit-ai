---
description: Create a standalone game repo and complete the full onboarding flow in one command.
argument-hint: "\"My First Game\" [--slug my-first-game] [--output-root ../studio-games] [--template starter] [--skip-git-init]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the bloxkit-ai repo root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /setup-new-game $ARGUMENTS`.
- If the user did not provide required arguments, ask for them before running the command.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/setup-new-game "My First Game"`

Manual follow-up:

- Open the generated .rbxl in Roblox Studio.
- Press Play once.
- Connect Rojo.
- Connect Roblox_Studio MCP in your agent client.
